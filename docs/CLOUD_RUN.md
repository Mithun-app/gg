# Cloud Run deployment

The included Docker image serves the built frontend on port 8080, which is the default Cloud Run container port. It excludes local dependencies, Git data, local databases and `.env` files from the image build context. `/health` returns a lightweight readiness response.

This image deploys the frontend demo only. The FastAPI backend is not included in the image, and the frontend currently uses its local demo state. Do not enter real personal information in a public deployment.

After Google Cloud authentication and project/region selection, build and deploy with:

```sh
gcloud run deploy foundry-lost-found \
  --source . \
  --region REGION \
  --project PROJECT_ID \
  --allow-unauthenticated \
  --port 8080 \
  --max 3 \
  --memory 512Mi
```

`--allow-unauthenticated` makes the service publicly reachable. Review that choice before deploying. Cloud Run prints the service URL after a successful deploy. For a private preview, remove `--allow-unauthenticated`.
