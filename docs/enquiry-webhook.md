# Clientflow enquiry webhook

The CRM exposes a server-to-server endpoint for proposal websites:

`POST /api/enquiries`

The endpoint is intentionally protected. It does not accept public browser requests without a shared secret, and it **only creates an enquiry**. It never creates a client automatically.

## Required server environment variables

Configure these in the Clientflow Vercel project for the Production environment:

- `ENQUIRY_WEBHOOK_SECRET`: a long, randomly generated secret shared only with the trusted proposal-site server.
- `SUPABASE_SERVICE_ROLE_KEY`: the Supabase service-role key. Keep it server-only. Never prefix it with `NEXT_PUBLIC_`, never put it in frontend code, and never commit it to Git.

The existing browser variables remain separate:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`

## Request

Send JSON with the header `x-clientflow-webhook-secret` set to the shared secret.

```http
POST https://YOUR-CLIENTFLOW-DOMAIN/api/enquiries
Content-Type: application/json
x-clientflow-webhook-secret: YOUR_SHARED_SECRET
```

Example body:

```json
{
  "source_name": "sat-proposal-1",
  "source_external_id": "enquiry-unique-id-from-source-site",
  "contact_name": "Student or parent name",
  "email": "person@example.com",
  "phone": "+201000000000",
  "company_name": null,
  "message": "Enquiry message"
}
```

`source_name` is required. The other fields are optional. Use a stable, unique `source_external_id` for each enquiry so retries do not create duplicates. Payloads are limited to 64 KB.

## Responses

- `201`: new enquiry stored.
- `200`: duplicate safely recognized by source name + external ID.
- `400`: invalid JSON or invalid fields.
- `401`: missing or incorrect webhook secret.
- `413`: request body is too large.
- `503`: server-only storage environment variables are not configured.

## Integration checklist

1. Add both server-only variables in Vercel and redeploy Production.
2. Store the same webhook secret in the proposal website's server environment, not its browser bundle.
3. Call the endpoint from the proposal website's server-side form handler after validation.
4. Keep the source enquiry in its own site as needed; Clientflow is the shared central inbox.
5. Verify the enquiry appears in Clientflow's Enquiry Inbox. Convert it to a client manually after review.

## SAT Math proposal website integration

Server-side forwarding code is now in place for the following proposal enquiry flows:

- `workstationneo-code/sat-proposal-1`: Abdullah Khaled SAT Math and Gabr Academy SAT English (`/` and `/wael`).
- `workstationneo-code/mohamed-ismail-proposal`: the Arabic website enquiry form, forwarded through `api/clientflow-enquiry.js`.
- `workstationneo-code/maximo-gold-proposal`: package selection form, forwarded by the existing `api/package-selection.js` server function.

Each source keeps its existing local submission/notification flow and forwards a copy to the central Clientflow inbox from server-side code. The shared secret is never exposed to browser code.

Configure this variable in the **Production environment of each source Vercel project** (SAT proposal, Mohamed Ismail and Maximo Gold):

- `CLIENTFLOW_WEBHOOK_SECRET`: exactly the same random secret as Clientflow's `ENQUIRY_WEBHOOK_SECRET`.

Optional override:

- `CLIENTFLOW_WEBHOOK_URL`: defaults to `https://clientflow-crm-workstationneo-5718.vercel.app/api/enquiries`.

After setting the source variable, redeploy each affected site's Production deployment. The local enquiry remains stored even if central sync is not yet configured; failed sync is logged server-side and does not lose the original submission.

### Integration status

The four enquiry flows above are code-integrated, but none is considered live-connected until the Clientflow Production variables and each source site's Production `CLIENTFLOW_WEBHOOK_SECRET` are configured, all affected sites are redeployed, and a real test enquiry appears in Clientflow. Do not put secrets in client-side code or commit them to Git.
