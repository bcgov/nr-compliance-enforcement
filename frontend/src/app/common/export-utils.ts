import axios from "axios";
import config from "@/config";
import { AUTH_TOKEN } from "@service/user-service";
import { FileWithPresignedUrl } from "@/app/store/reducers/bulk-download";

// Keeps a party name safe for a file name and the Content-Disposition header: no accents, and anything other
// than letters, digits and "-" becomes "_"
export const toFileNamePart = (value: string): string =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^A-Za-z0-9-]+/g, "_")
    .replace(/^_|_$/g, "");

//-- this is a janky solution, but as of 2024 it is still the widly
//-- accepted solution to download a file from a service
export const downloadPdf = (data: ArrayBuffer, fileName: string, elementId: string) => {
  const file = new Blob([data], { type: "application/pdf" });
  const fileURL = URL.createObjectURL(file);
  let link = document.createElement("a");
  link.id = elementId;
  link.href = fileURL;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
};

// Requests a PDF export from the document API and returns the PDF data
export const requestPdf = async (path: string, params: object): Promise<ArrayBuffer> => {
  axios.defaults.headers.common["Authorization"] = `Bearer ${localStorage.getItem(AUTH_TOKEN)}`;

  const url = `${config.API_BASE_URL}/v1/document/${path}`;
  const response = await axios.post(url, params, { responseType: "arraybuffer" });

  return response.data;
};

export const toPdfBlob = (data: ArrayBuffer): Blob => new Blob([data], { type: "application/pdf" });

export const toCsvBlob = (csv: string): Blob => new Blob([csv], { type: "text/csv;charset=utf-8;" });

// Wraps generated content as a file for bulkDownload. Its object URL is added to objectUrlsToRevoke so the caller
// can revoke it once the zip is done
export const toZipFile = (
  blob: Blob,
  name: string,
  folder: string | undefined,
  objectUrlsToRevoke: string[],
): FileWithPresignedUrl => {
  const url = URL.createObjectURL(blob);
  objectUrlsToRevoke.push(url);
  return { id: undefined, name, size: blob.size, url, ...(folder ? { folder } : {}) };
};

// Adds a number before the extension when a file name is already used, so files don't collide in the zip
export const getUniqueFileName = (fileName: string, usedNames: Set<string>): string => {
  const extensionIndex = fileName.lastIndexOf(".");
  const baseName = extensionIndex > 0 ? fileName.slice(0, extensionIndex) : fileName;
  const extension = extensionIndex > 0 ? fileName.slice(extensionIndex) : "";

  let uniqueName = fileName;
  let copy = 2;
  while (usedNames.has(uniqueName)) {
    uniqueName = `${baseName} (${copy})${extension}`;
    copy++;
  }

  usedNames.add(uniqueName);
  return uniqueName;
};

// Error text for a note or placeholder
export const describeError = (error: unknown): string => (error instanceof Error ? error.message : String(error));

// A text note zipped into the export to explain something that's missing. Named with an ERROR_ prefix, like
// bulkDownload's placeholders, and counted as failed in the download summary
export const toErrorNoteZipFile = (
  name: string,
  folder: string | undefined,
  note: string,
  objectUrlsToRevoke: string[],
): FileWithPresignedUrl => {
  const blob = new Blob([note], { type: "text/plain;charset=utf-8;" });
  return {
    ...toZipFile(blob, `ERROR_${name}.txt`, folder, objectUrlsToRevoke),
    isErrorPlaceholder: true,
  };
};

// A text file zipped in place of a file that couldn't be generated, named and placed like the file it replaces
export const toErrorPlaceholderZipFile = (
  fileName: string,
  folder: string | undefined,
  error: unknown,
  objectUrlsToRevoke: string[],
): FileWithPresignedUrl => {
  const errorMessage =
    `Failed to generate this file\n\n` +
    `Filename: ${fileName}\n` +
    `Error: ${describeError(error)}\n` +
    `Timestamp: ${new Date().toISOString()}\n`;

  return toErrorNoteZipFile(fileName, folder, errorMessage, objectUrlsToRevoke);
};

// Requests a PDF export as a file for bulkDownload. If it fails, an error placeholder is returned in its place so
// the rest of the export can carry on
export const requestPdfZipFile = async (
  path: string,
  params: object,
  fileName: string,
  folder: string | undefined,
  objectUrlsToRevoke: string[],
): Promise<FileWithPresignedUrl> => {
  try {
    const data = await requestPdf(path, params);
    return toZipFile(toPdfBlob(data), fileName, folder, objectUrlsToRevoke);
  } catch (error) {
    console.error(`Failed to generate ${fileName}:`, error);
    return toErrorPlaceholderZipFile(fileName, folder, error, objectUrlsToRevoke);
  }
};

// Maps items through an async function with at most `limit` running at once, keeping results in the items' order
export const mapWithLimit = async <T, R>(items: T[], limit: number, mapper: (item: T) => Promise<R>): Promise<R[]> => {
  const results: R[] = [];
  let nextIndex = 0;

  // Each worker takes the next item as soon as it finishes one
  const worker = async () => {
    while (nextIndex < items.length) {
      const index = nextIndex++;
      results[index] = await mapper(items[index]);
    }
  };

  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return results;
};
