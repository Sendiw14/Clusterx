# CLUSTERX worker image. Build from the repository root:
#   docker build -f apps/worker/Dockerfile -t clusterx-worker:dev .
# Static binary on distroless (nonroot UID 65532); runs with a read-only root filesystem.
# Base images are pinned by tag and multi-arch index digest; update both together.

FROM golang:1.27.5-trixie@sha256:9e90ede802d84ae4c908cea5ebd9751386bd5c925d94e51c45b38844341e4e50 AS build
ENV CGO_ENABLED=0 GOWORK=off GOFLAGS=-trimpath GOTOOLCHAIN=local
WORKDIR /src
COPY packages/proto/go.mod packages/proto/go.sum packages/proto/
COPY packages/sdk-go/go.mod packages/sdk-go/go.sum packages/sdk-go/
COPY examples/basic-jobs/go.mod examples/basic-jobs/go.sum examples/basic-jobs/
COPY apps/worker/go.mod apps/worker/go.sum apps/worker/
RUN cd apps/worker && go mod download && go mod verify
COPY packages/proto/ packages/proto/
COPY packages/sdk-go/ packages/sdk-go/
COPY examples/basic-jobs/ examples/basic-jobs/
COPY apps/worker/ apps/worker/
ARG VERSION=dev
RUN cd apps/worker && go build -ldflags "-s -w -X main.version=${VERSION}" -o /out/clusterx-worker ./cmd/clusterx-worker

FROM gcr.io/distroless/static-debian13:nonroot@sha256:aafe993665bf6200db38a02c11a9351e782a84b6a45e7f33b6695638c88e3931
COPY --from=build /out/clusterx-worker /usr/local/bin/clusterx-worker
USER 65532:65532
# The worker listens on no port; it dials the control plane.
ENTRYPOINT ["/usr/local/bin/clusterx-worker"]
