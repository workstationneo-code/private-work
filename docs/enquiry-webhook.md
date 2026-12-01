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

The repository `workstationneo-code/sat-proposal-1` now includes a server-side forwarding route at `POST /api/clientflow-enquiry`. Both the Abdullah Khaled SAT Math form and the Gabr Academy SAT English form first store the enquiry in their existing Supabase tables, then call the Clientflow endpoint from the server. The shared secret is never exposed to browser code.

Configure this variable in the **SAT proposal site's Vercel Production environment**:

- `CLIENTFLOW_WEBHOOK_SECRET`: exactly the same random secret as Clientflow's `ENQUIRY_WEBHOOK_SECRET`.

Optional override:

- `CLIENTFLOW_WEBHOOK_URL`: defaults to `https://clientflow-crm-workstationneo-5718.vercel.app/api/enquiries`.

After setting the source variable, redeploy the SAT proposal site's Production deployment. The local enquiry remains stored even if central sync is not yet configured; failed sync is logged server-side and does not lose the original submission.

### Other proposal sites

Mohamed Ismail and Maximo Gold are not connected yet. Their current GitHub repositories do not contain source files to update. Once their active source repositories are identified, each needs a server-side forwarder using the same pattern and the shared secret in its own Production environment. Do not put the secret in client-side code or commit it to Git.
