# BOAN: questionnaire emails to enquiries@boan.uk

## Set the notification recipient

The website stores submitted questionnaires in Netlify Forms. The email recipient is a Netlify account setting; changing website code does not update that setting.

1. After deployment, open Netlify → Forms → Submission notifications.
2. Edit or add an Email notification for **boan-health-questionnaire**, with recipient **enquiries@boan.uk**.
3. Do the same for **boan-contact**, or use one notification applying to all forms if appropriate. Remove the previous recipient from those notifications if it should no longer receive submissions.
4. Open the confirmation email sent to **enquiries@boan.uk** and confirm the subscription. A notification marked Waiting for confirmation is not active.
5. Send a clearly labelled sample from the production website. Check both the Netlify submission and the enquiries inbox, including junk/quarantine. If ordinary emails cannot reach that address, first check that the mailbox or alias exists in GoDaddy/Microsoft 365.

No Excel collection or spreadsheet connection is used. The health questionnaire requires a mobile number after the email address and at least one programme selection. Mobile numbers are included in the submitted record and any completed document.

## Optional completed PDF attachments

Standard Netlify email notifications contain the response fields; they do not automatically generate a completed PDF attachment. The sample PDF is fictional and demonstrates the retained document format. PDF email delivery is not active until a delivery service is connected.

The protected Netlify Function at **https://www.boan.uk/.netlify/functions/prepare-health-report** can prepare the completed document. It requires a private **HEALTH_REPORTING_SECRET** of at least 32 random characters in the Netlify Functions environment. Keep this secret out of browser code, GitHub and chat. The function checks the answers and consent, ignores submitted markup, and constructs escaped document content. It does not send email itself.

An optional Microsoft workflow, if BOAN later has the necessary apps and licences, is:

1. Configure a private Power Automate HTTP trigger and a Netlify HTTP POST notification scoped only to **boan-health-questionnaire**. Keep the generated signed trigger URL only in Netlify account settings. HTTP actions may require Power Automate Premium.
2. Call the protected preparation endpoint with POST, Content-Type application/json, Authorization Bearer followed by the private secret, and the body from `json(triggerBody()?['payload']?['data']?['response-data'])`. Enable secure inputs/outputs and restrict access to run history.
3. If preparation succeeds, use the returned **completedHtml** to create a temporary HTML file in a restricted OneDrive for Business folder. Convert that file to PDF. Verify that your account supports the conversion. Never use browser-supplied HTML as a fallback.
4. Send the PDF File content as an actual attachment through Office 365 Outlook, with **To fixed to enquiries@boan.uk**. Use the returned attachmentName. Delete the temporary HTML after successful processing and inspect failed runs before retrying to avoid duplicate emails.

This route requires OneDrive/Power Automate access and an authorised mailbox connection. Email Essentials alone must not be assumed to include those apps. It has no spreadsheet action. An alternative PDF-capable delivery service would also need its own authenticated account connection.

A successful website confirmation means Netlify received the questionnaire. It does not verify email delivery. The optional PDF preparation and account settings must be tested before treating attachments as live. No live recipient configuration, email delivery or Microsoft connection is enabled by this repository.
