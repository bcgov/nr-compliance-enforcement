import { Injectable } from "@nestjs/common";
import axios, { AxiosRequestConfig, AxiosResponse } from "axios";
import { UUID } from "node:crypto";
import { isUuid } from "../../common/methods";

@Injectable()
export class ChefsService {
  getFile = async (fileId: UUID): Promise<AxiosResponse<Buffer>> => {
    if (!isUuid(fileId)) {
      throw new Error("Invalid CHEFS file id.");
    }
    const url = `${process.env.CHEFS_API_URL}/files/${fileId}`;
    // CHEFS API keys use basic auth: the username is the form id and the password is the form's API key.
    const config: AxiosRequestConfig = {
      responseType: "arraybuffer",
      auth: {
        username: process.env.CHEFS_FORM_ID,
        password: process.env.CHEFS_API_KEY,
      },
      proxy: false,
    };
    return await axios.get(url, config);
  };
}
