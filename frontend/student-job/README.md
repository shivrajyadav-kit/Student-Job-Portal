# CampusGig frontend

The React app uses the CampusGig API for the public gig marketplace and
role-based student, provider, and admin workspaces. Students can manage their
profiles, applications, assignments, attendance, earnings, disputes, ratings,
and notifications. Providers can manage gigs and applicants, submit
verification documents, track assignments and attendance, and make eligible
fixed-price payments. Admins can review providers and resolve disputes.

## Local development

1. Start the backend from `backend/src` with `npm start`. It listens on port
   `3000` by default and requires the backend's MongoDB, Redis, and JWT
   environment variables.
2. Start this app with `npm run dev`. Vite proxies `/api` requests to
   `http://localhost:3000`.

For a separately hosted API, set `VITE_API_BASE_URL` to the API base URL,
including `/api/v1`, when building the frontend. Configure the backend's
`FRONTEND_URL` with the frontend origin (or a comma-separated list of origins)
to allow browser requests from that deployment.

Password recovery requires the backend email and OTP configuration. Provider
checkout uses Razorpay Checkout and requires the backend Razorpay credentials;
hourly and daily payments are not supported by the current payment API.

## Build and lint

- `npm run build`
- `npm run lint`
