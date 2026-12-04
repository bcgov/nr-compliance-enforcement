export interface NewComplaintEmailDetail {
  label: string;
  value: string;
}

export interface NewComplaintEmailAttachment {
  name: string;
  size: string;
  // false when the file was too large to attach or couldn't be retrieved from CHEFS
  attached: boolean;
}

export interface GenerateNewComplaintEmailParams {
  complaintId: string;
  complaintTypeDescription: string;
  complaintUrl?: string;
  details: NewComplaintEmailDetail[];
  attachments?: NewComplaintEmailAttachment[];
  supportEmail?: string;
}

// Submitted values come from the public, so escape them before putting them in the HTML body.
export const escapeHtml = (value: string): string =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");

const formatValue = (value: string): string => escapeHtml(value).replaceAll(/\r?\n/g, "<br>");

// Placeholder template for the business notification sent when a complaint arrives from CHEFS.
// The formal templates will replace this later.
export function generateNewComplaintEmailBody(params: GenerateNewComplaintEmailParams): string {
  const { complaintId, complaintTypeDescription, complaintUrl, details, attachments = [], supportEmail } = params;

  const complaintReference = complaintUrl
    ? `<a href="${escapeHtml(complaintUrl)}">#${escapeHtml(complaintId)}</a>`
    : `#${escapeHtml(complaintId)}`;

  const attachmentSection = generateAttachmentSection(attachments, {
    notAttachedLabel: "not attached, view it in NatSuite",
    notAttachedNote:
      "Some files were too large to attach or could not be retrieved. You can view all files on the complaint in NatSuite.",
  });

  const linkNote = complaintUrl ? "<p>You can view and manage the complaint in NatSuite using the link above.</p>" : "";

  return `<p>Hello,</p>
<p>A new ${escapeHtml(
    complaintTypeDescription,
  )} complaint ${complaintReference} has been submitted through the online complaint form and added to NatSuite.</p>
${generateDetailsTable(details)}
${attachmentSection}
${linkNote}
${generateFooter(supportEmail)}`;
}

export interface GenerateChefsHwcEmailParams {
  confirmationId: string;
  details: NewComplaintEmailDetail[];
  attachments?: NewComplaintEmailAttachment[];
  supportEmail?: string;
}

// Human wildlife conflict reports from the online form aren't added to NatSuite, so this email to the ECC is
// the only place the details and files are sent.
export function generateChefsHwcEmailBody(params: GenerateChefsHwcEmailParams): string {
  const { confirmationId, details, attachments = [], supportEmail } = params;
  const confirmation = escapeHtml(confirmationId);
  
  const supportContact = supportEmail ? escapeHtml(supportEmail) : "NatSuite support";

  const attachmentSection = generateAttachmentSection(attachments, {
    notAttachedLabel: "not attached",
    notAttachedNote: `Some files were too large to attach or could not be retrieved. To get a copy, contact ${supportContact} with CHEFS confirmation ID ${confirmation}.`,
  });

  return `<p>Hello,</p>
<p>A new human wildlife conflict report (CHEFS confirmation ID ${confirmation}) has been submitted through the online complaint form. It has not been added to NatSuite.</p>
${generateDetailsTable(details)}
${attachmentSection}
${generateFooter(supportEmail)}`;
}

function generateDetailsTable(details: NewComplaintEmailDetail[]): string {
  const rows = details
    .map(
      ({ label, value }) =>
        `  <tr>
    <th style="text-align: left; vertical-align: top; padding: 4px 16px 4px 0;">${escapeHtml(label)}</th>
    <td style="vertical-align: top; padding: 4px 0;">${formatValue(value)}</td>
  </tr>`,
    )
    .join("\n");

  return `<table style="border-collapse: collapse;">
${rows}
</table>`;
}

function generateFooter(supportEmail?: string): string {
  const supportNote = supportEmail ? ` If you need technical support, please contact ${escapeHtml(supportEmail)}.` : "";
  return `<p>Please note this is an automated email from NatSuite.${supportNote}</p>
`;
}

// How files that couldn't be attached are described, depending on where the reader can find them.
interface NotAttachedText {
  notAttachedLabel: string;
  notAttachedNote: string;
}

function generateAttachmentSection(
  attachments: NewComplaintEmailAttachment[],
  { notAttachedLabel, notAttachedNote }: NotAttachedText,
): string {
  if (attachments.length === 0) {
    return "";
  }

  const notAttachedSuffix = ` <em>- ${notAttachedLabel}</em>`;
  const items = attachments
    .map(({ name, size, attached }) => {
      const suffix = attached ? "" : notAttachedSuffix;
      return `  <li>${escapeHtml(name)} (${escapeHtml(size)})${suffix}</li>`;
    })
    .join("\n");

  const missingFilesNote = attachments.some((attachment) => !attachment.attached) ? `<p>${notAttachedNote}</p>` : "";

  return `<p><strong>Attachments</strong></p>
<ul>
${items}
</ul>
${missingFilesNote}`;
}
