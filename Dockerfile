# OpenHack app image. Build context: the repository root.
# The dashboard stays loopback-only on a normal install; this image sets
# OPENHACK_BIND=0.0.0.0 so a published host port can reach it. Host checks still
# accept only localhost.
FROM oven/bun:1.4.5 AS build
WORKDIR /src
COPY package.json bun.lock .bun-version ./
RUN bun install --frozen-lockfile
COPY . .
ARG TARGETARCH
RUN target=bun-linux-x64 \
    && if [ "$TARGETARCH" = "arm64" ]; then target=bun-linux-arm64; fi \
    && bun run build:standalone --target="$target" \
    && mkdir -p /out \
    && if [ "$TARGETARCH" = "arm64" ]; then cp dist/standalone/linux-arm64/openhack /out/openhack; \
       else cp dist/standalone/linux-x64/openhack /out/openhack; fi

FROM debian:bookworm-slim
ARG TARGETARCH
ARG DOCKER_VERSION=27.5.1
ARG DOCKER_SHA256_X86_64=4f798b3ee1e0140eab5bf30b0edc4e84f4cdb53255a429dc3bbae9524845d640
ARG DOCKER_SHA256_AARCH64=e6b53725a73763ab3f988c73f8772eaed429754c1a579db5ff11f21990fd1817
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates curl \
    && arch="$(uname -m)" \
    && case "$arch" in \
         x86_64) expected="$DOCKER_SHA256_X86_64" ;; \
         aarch64) expected="$DOCKER_SHA256_AARCH64" ;; \
         *) echo "unsupported architecture: $arch" >&2; exit 1 ;; \
       esac \
    && curl -fsSL "https://download.docker.com/linux/static/stable/${arch}/docker-${DOCKER_VERSION}.tgz" -o /tmp/docker.tgz \
    && echo "${expected}  /tmp/docker.tgz" | sha256sum -c - \
    && tar -xz -C /usr/local/bin --strip-components=1 -f /tmp/docker.tgz docker/docker \
    && rm -f /tmp/docker.tgz \
    && apt-get purge -y curl && apt-get autoremove -y && rm -rf /var/lib/apt/lists/* \
    && docker --version
COPY --from=build /out/openhack /usr/local/bin/openhack
RUN chmod 755 /usr/local/bin/openhack && mkdir -p /data /work
ENV OPENHACK_HOME=/data OPENHACK_BIND=0.0.0.0 OPENHACK_NO_UPDATE_CHECK=1
VOLUME ["/data"]
EXPOSE 6969
WORKDIR /work
ENTRYPOINT ["openhack"]
CMD ["dashboard", "--no-open", "--port", "6969"]
