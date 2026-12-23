# Replaces the running API with the newest published one, if it is different.
set -eu

compose() { docker compose --file compose.server.yaml "$@"; }
revision() {
  docker inspect --format \
    '{{ index .Config.Labels "org.opencontainers.image.revision" }}' "$1"
}

running=$(compose ps --quiet api)
# Someone stopped the API on purpose.
[ -n "$running" ] || exit 0

compose pull --quiet api
image=$(docker inspect --format '{{ .Config.Image }}' "$running")
[ "$(revision "$running")" != "$(revision "$image")" ] || exit 0

echo "Updating from $(revision "$running") to $(revision "$image")"
old_image=$(docker inspect --format '{{ .Image }}' "$running")
# When a migration fails, this stops here and the old version keeps running.
compose run --rm --no-deps release
compose up --detach --no-deps --wait api
# Otherwise old images fill the disk. The first release still holds on to one.
compose rm --force release
docker image rm "$old_image"
echo 'Updated'
