import { Injectable, Logger } from "@nestjs/common";
import { HttpService } from "@nestjs/axios";
import { catchError, firstValueFrom } from "rxjs";
import { AxiosError, AxiosRequestConfig } from "axios";
import { Feature } from "../../types/bc_geocoder/bcGeocoderType";

// Minimum BC Geocoder score required before a result is trusted to populate coordinates
const MIN_CONFIDENCE_SCORE = 90;
// Maximum time to wait for the BC Geocoder, so a slow geocoder doesn't hold up complaint saves or intake
const GEOCODER_TIMEOUT_MS = 15000;

@Injectable()
export class BcGeoCoderService {
  private readonly logger = new Logger(BcGeoCoderService.name);

  constructor(private readonly httpService: HttpService) {}

  // given a localityName (community, for example) and an address, return the Feature given by BC Geocoder
  async findAll(localityName: string, addressString: string): Promise<Feature> {
    const maxResults = 1; // will need to update this for the purposes of autocomplete.
    let apiUrl: string;
    this.logger.debug(
      `Calling BC Geocoder.  Parameters sent to backend were localityName: ${localityName} and addressString: ${addressString}`,
    );
    // Free-text values must be encoded so characters like # and & don't truncate or split the query string
    const encodedAddress = encodeURIComponent(addressString ?? "");
    const encodedLocality = encodeURIComponent(localityName ?? "");
    if (addressString && localityName) {
      this.logger.debug(`Calling BC Geocoder with address ${addressString} and community ${localityName}`);

      apiUrl = `${process.env.BC_GEOCODER_API_URL}/addresses.json?addressString=${encodedAddress},${encodedLocality},bc&locationDescriptor=any&maxResults=${maxResults}&interpolation=adaptive&echo=true&brief=false&autoComplete=true&setBack=0&outputSRS=4326&minScore=90`;
    } else if (localityName) {
      this.logger.debug(`Calling BC Geocoder with community ${localityName}`);
      apiUrl = `${process.env.BC_GEOCODER_API_URL}/addresses.json?locationDescriptor=any&maxResults=${maxResults}&interpolation=adaptive&echo=true&brief=false&autoComplete=false&setBack=0&outputSRS=4326&minScore=1&localityName=${encodedLocality}&provinceCode=BC`;
    } else if (addressString && addressString.length > 0) {
      this.logger.debug(`Calling BC Geocoder with address ${addressString}`);
      apiUrl = `${process.env.BC_GEOCODER_API_URL}/addresses.json?addressString=${encodedAddress}&locationDescriptor=any&maxResults=${maxResults}&interpolation=adaptive&echo=true&brief=false&autoComplete=true&setBack=0&outputSRS=4326&minScore=90&provinceCode=BC`;
    }
    if (apiUrl) {
      const apiKey = process.env.BC_GEOCODER_API_KEY;

      const headers = {
        apikey: apiKey,
        // Add any other headers you need here
      };

      const config: AxiosRequestConfig = {
        headers,
        timeout: GEOCODER_TIMEOUT_MS,
        // Add any other Axios request configuration options here
      };
      try {
        const { data } = await firstValueFrom(
          this.httpService.get<any>(apiUrl, config).pipe(
            catchError((error: AxiosError) => {
              this.logger.error(error.response);
              throw "Error getting BC Geocoder response";
            }),
          ),
        );
        return data;
      } catch {}
      return null;
    }
  }

  // Given a community and an address, returns the geocoded [longitude, latitude] when the BC Geocoder returns a single
  // match at or above the minimum confidence score.  Returns null otherwise, including when the geocoder call fails,
  // so callers can always save without coordinates.
  async findConfidentCoordinates(localityName: string, addressString: string): Promise<number[] | null> {
    if (!addressString) {
      return null;
    }

    try {
      const response = await this.findAll(localityName, addressString);
      const features = response?.features ?? [];
      if (features.length === 1 && features[0].properties?.score >= MIN_CONFIDENCE_SCORE) {
        return features[0].geometry.coordinates;
      }
    } catch (error) {
      this.logger.error(`Unable to geocode complaint address: ${error}`);
    }

    return null;
  }
}
