# BOAN: completed questionnaires by email and in one Excel worksheet

Status: connection-ready files and website payload. The Microsoft flow is not installed or connected by this repository. A successful website confirmation means Netlify received the form; it does not confirm email delivery or an Excel update.

## Check the current missing emails

1. Open Netlify → BOAN project → Forms → Active forms → **boan-health-questionnaire**. Check whether the completed questionnaire is there. If it is missing, first check the production deployment and form detection. Do not change working Microsoft email DNS as a remedy for a form setting.
2. Under **Submission notifications**, check that the Email notification applies to **boan-health-questionnaire**, rather than just **boan-contact**, and uses **hello@boan.uk**.
3. Confirm the subscription email in that mailbox. If Netlify says **Waiting for hello@boan.uk to confirm**, the subscription is not active. Check junk and Microsoft quarantine; recreate the notification if the confirmation cannot be found. Then make a clearly labelled sample submission on the production site.
4. If the subscription is confirmed but the sample does not arrive, use Microsoft message trace/quarantine to distinguish a rejected message from a notification that was never generated. The website code cannot inspect these account settings.

## Recommended automation

**BOAN website → Netlify Forms → private Power Automate webhook → Excel row + completed PDF email to hello@boan.uk.**

This route does not depend on Netlify's email notification arriving. Microsoft 365 sends the completed PDF email through the connected mailbox.

You need:

- Netlify administration access to add an outgoing form webhook.
- A Microsoft account with **Excel Online (Business)** and **OneDrive for Business or SharePoint**. GoDaddy **Email Essentials alone** does not provide the workbook service.
- Power Automate access and the appropriate licence for an HTTP request trigger and HTTP action, which may require **Power Automate Premium**. Confirm the actual connector/licence requirements in your tenant before activating or purchasing anything. This is not promised to be free.
- OneDrive for Business access to convert the completed HTML document into PDF, and an **Office 365 Outlook** connection authorised to send the email. The sender can be a BOAN account; the recipient is fixed to **hello@boan.uk**.

Keep the workbook and temporary documents in a restricted BOAN folder, not a website/public downloads folder. Only the blank workbook and fictional sample provided here are public.

## Files

- **boan-health-responses-template.xlsx**: one worksheet, **Responses**, containing the Excel table **BOANResponses**. Each submitted questionnaire gets one row. Each question gets its own column; header comments contain the full wording. “Not asked” distinguishes skipped branches from a No answer. The table starts with an empty insertion row.
- **boan-completed-questionnaire-SAMPLE.pdf**: a fictional example of the attachment's content and BOAN styling. It is not anyone's response.
- **boan-health-response-schema.json**: schema for the Power Automate Parse JSON action.
- **boan-excel-column-mapping.json**: exact expressions for the spreadsheet columns if the designer asks for individual mappings. This is a mapping reference, not an importable flow.

## Build the flow in Power Automate

### 1. Store the blank workbook

Upload **boan-health-responses-template.xlsx** to BOAN's restricted OneDrive for Business or SharePoint library. Open it once in Excel online. Keep the **Responses** worksheet and **BOANResponses** table names. Do not give the public edit access.

### 2. Receive the Netlify webhook

Create a cloud flow using **When an HTTP request is received**. Use an object request schema with a `payload` object containing a `data` object. The Netlify form's data fields include a string named `response-data`. Treat all submitted fields as untrusted input.

Netlify needs a callable webhook URL. If the trigger offers authentication choices, use the option that permits Netlify to call it, and treat the generated signed URL as a secret. Keep it in Netlify's notification settings only; never put it in the website, browser JavaScript, a public document or GitHub. Some tenants restrict anonymous/signed webhook triggers; an administrator may need to enable an approved integration.

Enable trigger concurrency control with degree **1** to avoid simultaneous writes to the Excel file. Configure this Netlify notification for **boan-health-questionnaire only**. Do not use an all-forms webhook.

Deploy the website change, including the **prepare-health-report** Netlify Function. In the Netlify project’s environment-variable settings, add a long random **HEALTH_REPORTING_SECRET** for the Functions runtime and redeploy. Use at least 32 random characters. Keep this value private and out of GitHub, browser code and chat.

Add a Power Automate **HTTP** action named **Prepare_report**:

- **Method:** POST.
- **URI:** `https://www.boan.uk/.netlify/functions/prepare-health-report`.
- **Content-Type header:** `application/json`.
- **Authorization header:** `Bearer ` followed by the same private HEALTH_REPORTING_SECRET value.
- **Body:** the following expression:

```
json(triggerBody()?['payload']?['data']?['response-data'])
```

Enable **Secure inputs** and **Secure outputs** for actions containing the secret and health answers, and restrict access to the flow. The endpoint defaults to unavailable until the secret is configured. It checks the required answers and current consent, rebuilds the Excel row, and escapes the completed document on the server. It deliberately ignores any spreadsheet formulas or document markup supplied by the visitor. Stop the flow if this action fails; do not fall back to browser-supplied HTML.

Add **Parse JSON**, name it **Parse_response**, and set Content to:

```
body('Prepare_report')?['record']
```

Paste the provided **boan-health-response-schema.json** as its schema. Reject missing payloads or schema versions other than 1. Older submissions made before this website change will not contain this field and need a separate backfill from their retained Netlify reports; do not treat them as blank answers.

### 3. Check the submission reference, then add one Excel row

Choose **Excel Online (Business) → List rows present in a table**, using the uploaded file and **BOANResponses**. Use the SubmissionID from Parse_response to check whether that reference already exists. Enable pagination if reading a table larger than the action's default page size.

For an OData Filter Query, quote the reference and escape any apostrophes. This copyable expression does both:

```
concat('SubmissionID eq ', decodeUriComponent('%27'), replace(body('Parse_response')?['submissionId'], decodeUriComponent('%27'), concat(decodeUriComponent('%27'), decodeUriComponent('%27'))), decodeUriComponent('%27'))
```

If that reference exists, stop the duplicate run and inspect the original run if email delivery needs attention. Do not blindly resend email or insert a second row.

Otherwise use **Add a row into a table**, selecting the same file and table. The complete row object is:

```
body('Parse_response')?['excelRow']
```

If the designer exposes a single **Row** input for a custom table value, use that expression. If it exposes the individual columns, map each one using **boan-excel-column-mapping.json**. For example:

```
body('Parse_response')?['excelRow']?['Name']
body('Parse_response')?['excelRow']?['Email']
body('Parse_response')?['excelRow']?['G1']
```

Use the supplied row values unchanged: they are text-safe for Excel. Do not convert them into formulas. “Not asked” must remain distinct from No. Repeat participation is a new questionnaire row; references prevent duplicate delivery attempts, not repeat visits by the same woman.

### 4. Create and convert the completed document

Use **OneDrive for Business → Create file** in a restricted temporary folder. Use a filename based on the flow's own run reference, for example:

```
concat('BOAN-questionnaire-', workflow()?['run']?['name'], '.html')
```

Set File Content to:

```
body('Prepare_report')?['completedHtml']
```

Use **OneDrive for Business → Convert file**, select the file ID from Create file and target **PDF**. Confirm that HTML-to-PDF conversion is supported and enabled in your account. The server-generated completed HTML is self-contained, with no scripts, external images or fonts. The sample PDF was rendered with Chromium; Microsoft conversion must be checked in your tenant for layout and completeness.

### 5. Email the PDF

Use **Office 365 Outlook → Send an email (V2)**:

- **To:** hello@boan.uk — enter this literal address, not a value supplied by the visitor.
- **Subject:** BOAN — completed health questionnaire.
- **Body:** identify it as a new registration and include the submission reference. Avoid putting health answers into the subject line.
- **Attachment name:** BOAN-completed-health-questionnaire.pdf.
- **Attachment content:** the PDF **File content** output of Convert file. Do not attach just a URL or the original unfilled questionnaire.

Delete the temporary HTML using the appropriate OneDrive action after the PDF is converted and email is accepted. Handle failed runs in Power Automate's run history, including any temporary document left behind. Excel recording and email sending are separate actions: either can fail independently. Check which action completed before rerunning, to avoid duplicates. Limit flow run-history access and apply appropriate retention because the history contains health information.

### 6. Connect Netlify and test privately

Save the flow and copy its generated HTTP POST URL. In Netlify **Forms → Submission notifications → Add notification → HTTP POST/webhook**, choose **boan-health-questionnaire** and paste the URL. Keep any existing email notification for now; remove it only once the new delivery route is proven if you no longer want duplicate plain-text emails.

Submit clearly labelled sample details on **www.boan.uk**, then check all three:

1. The entry exists in Netlify.
2. Exactly one new row appears in **BOANResponses**, with applicable answers in the correct columns.
3. **hello@boan.uk** receives an actual PDF attachment containing the same answers, declaration and consent.

Test the all-No route and a Yes route, including accented names. Check failure handling and duplicate references before using real responses. The website's Deploy Preview and downloadable mockup deliberately do not send.

This guide prepares a specific integration; it does not create cloud connections, install a flow, verify Microsoft licensing or prove mailbox delivery. Those actions require access to BOAN's Netlify and Microsoft accounts.
