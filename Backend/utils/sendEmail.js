const BREVO_SEND_EMAIL_URL = "https://api.brevo.com/v3/smtp/email";

const sendEmail = async (to, subject, html, attachments = []) => {
  const apiKey = process.env.BREVO_API_KEY;
  const senderEmail = process.env.SENDER_EMAIL;

  if (!apiKey) {
    throw new Error("BREVO_API_KEY is not configured");
  }

  if (!senderEmail) {
    throw new Error("SENDER_EMAIL is not configured");
  }

  const brevoAttachments = attachments.map(({ filename, path, url, content }) => {
    if (content) {
      return { name: filename, content };
    }

    const attachmentUrl = url || path;
    if (!attachmentUrl) {
      throw new Error(`Attachment ${filename || "(unnamed)"} needs a URL or base64 content`);
    }

    return { name: filename, url: attachmentUrl };
  });

  const response = await fetch(BREVO_SEND_EMAIL_URL, {
    method: "POST",
    headers: {
      "accept": "application/json",
      "api-key": apiKey,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      sender: { email: senderEmail },
      to: [{ email: to }],
      subject,
      htmlContent: html,
      ...(brevoAttachments.length > 0 ? { attachment: brevoAttachments } : {}),
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error(`Brevo email API returned ${response.status}: ${errorText}`);
    throw new Error(`Brevo email send failed with status ${response.status}`);
  }

  const result = await response.json();
  console.log(`Email accepted by Brevo for ${to}; messageId=${result.messageId || "unknown"}`);
  return result;
};

export default sendEmail;
