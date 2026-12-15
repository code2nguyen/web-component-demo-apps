#!/bin/bash
set -eo pipefail
mkdir -p node_modules/.folio
cd node_modules/.folio
curl -fsSL --retry 2 https://github.com/PostgREST/postgrest/releases/download/v13.0.7/postgrest-v13.0.7-linux-static-x86-64.tar.xz | tar xJ postgrest
curl -fsSL --retry 2 https://github.com/axllent/mailpit/releases/download/v1.27.8/mailpit-linux-amd64.tar.gz | tar xz mailpit
