import { Test, TestingModule } from "@nestjs/testing";
import { BcGeoCoderService } from "./bc_geo_coder.service";
import { HttpService, HttpModule } from "@nestjs/axios";
import { Feature } from "../../types/bc_geocoder/bcGeocoderType";
import { AxiosResponse } from "axios";
import { of, throwError } from "rxjs";

describe("BcGeoCoderService", () => {
  let service: BcGeoCoderService;
  let httpService: HttpService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [BcGeoCoderService],
      imports: [HttpModule],
    }).compile();

    service = await module.resolve<BcGeoCoderService>(BcGeoCoderService);
    httpService = await module.resolve<HttpService>(HttpService);
  });

  it("should be defined", () => {
    expect(service).toBeDefined();
  });

  it("should return coordinates for a given address", async () => {
    const mockCoordinates = [-123.3776552, 48.4406837];

    const mockResponse: AxiosResponse = {
      data: {
        features: [
          {
            geometry: {
              coordinates: mockCoordinates,
            },
          },
        ],
      },
      status: 200,
      statusText: "OK",
      headers: {},
      config: {
        headers: undefined,
      },
    };

    jest.spyOn(httpService, "get").mockReturnValue(of(mockResponse));
    const features: Feature = await service.findAll("Victoria", "2975 Jutland Road");

    expect(features.features[0].geometry.coordinates).toEqual(mockCoordinates);
  });

  describe("findConfidentCoordinates", () => {
    const mockCoordinates = [-123.3776552, 48.4406837];

    // Builds a geocoder response with one feature per set of coordinates, each with the given score
    const geocoderResponse = (score: number, featureCoordinates: number[][]): AxiosResponse => ({
      data: {
        features: featureCoordinates.map((coordinates) => ({ geometry: { coordinates }, properties: { score } })),
      },
      status: 200,
      statusText: "OK",
      headers: {},
      config: {
        headers: undefined,
      },
    });

    it("returns the coordinates when there is a single confident match", async () => {
      jest.spyOn(httpService, "get").mockReturnValue(of(geocoderResponse(90, [mockCoordinates])));

      const coordinates = await service.findConfidentCoordinates("Victoria", "2975 Jutland Road");

      expect(coordinates).toEqual(mockCoordinates);
    });

    it("returns null when the match is below the minimum confidence score", async () => {
      jest.spyOn(httpService, "get").mockReturnValue(of(geocoderResponse(1, [mockCoordinates])));

      const coordinates = await service.findConfidentCoordinates("Victoria", "2975 Jutland Road");

      expect(coordinates).toBeNull();
    });

    it("returns null when there is no match", async () => {
      jest.spyOn(httpService, "get").mockReturnValue(of(geocoderResponse(90, [])));

      const coordinates = await service.findConfidentCoordinates("Victoria", "Not a real road");

      expect(coordinates).toBeNull();
    });

    it("returns null without calling the geocoder when there is no address", async () => {
      const getSpy = jest.spyOn(httpService, "get");

      const coordinates = await service.findConfidentCoordinates("Victoria", "");

      expect(coordinates).toBeNull();
      expect(getSpy).not.toHaveBeenCalled();
    });

    it("returns null when the geocoder call fails", async () => {
      jest.spyOn(httpService, "get").mockReturnValue(throwError(() => new Error("Geocoder is down")));

      const coordinates = await service.findConfidentCoordinates("Victoria", "2975 Jutland Road");

      expect(coordinates).toBeNull();
    });
  });
});
