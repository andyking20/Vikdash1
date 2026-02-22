# VikDash Development Workflow

This document outlines the standard workflow agreed upon for developing VikDash.

## The Standard Workflow

1.  **Request:** The user asks for a feature or modification (e.g., "Make the button blue").
2.  **Local Development:** I (the AI) write the code locally. The user checks it on a local development server (e.g., `localhost:3000`) to test the changes and confirm they look good.
3.  **Approval:** The user explicitly tells me to "push it live" or "push to GitHub".
4.  **Deployment:** I commit and push the code to the GitHub repository (`Vikdash1`). Vercel then automatically detects the changes, builds the app, and updates the live website (`vikdash.com`) in the background usually within 2 minutes.

**Rule:** Always test features locally first before pushing to production. Only push to GitHub when explicitly instructed by the user.
