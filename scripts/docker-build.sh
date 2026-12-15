#!/bin/sh
# Build the app image, keep a timestamped tag for each build, and remove all
# but the newest KEEP builds (default 3) so old images don't fill the disk.
#
#   ./scripts/docker-build.sh            # build + prune
#   KEEP=5 ./scripts/docker-build.sh     # keep 5 builds
#
# The running stack keeps using avarewase-auth:latest; the timestamp tags are
# only there so previous builds can be rolled back to:
#   docker tag avarewase-auth:<timestamp> avarewase-auth:latest && docker compose up -d
set -eu

cd "$(dirname "$0")/.."

IMAGE="avarewase-auth"
KEEP="${KEEP:-3}"

docker compose build app
docker tag "$IMAGE:latest" "$IMAGE:$(date +%Y%m%d-%H%M%S)"

# Timestamp tags only (never "latest"), newest first, skip the first KEEP.
# An image still used by a container is refused by `docker rmi` and left alone.
docker images "$IMAGE" --format '{{.Tag}}' \
    | grep -E '^[0-9]{8}-[0-9]{6}$' \
    | sort -r \
    | tail -n +"$((KEEP + 1))" \
    | while read -r tag; do
        echo "Removing old build $IMAGE:$tag"
        docker rmi "$IMAGE:$tag" || true
    done

# Drop the untagged layers left behind by superseded builds.
docker image prune -f
