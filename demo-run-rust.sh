#!/bin/sh
# Starts the Rust demo on this machine only, with its own database under .demo-rust/.
set -e
. "$HOME/.cargo/env"
cd "$(dirname "$0")/rust"
cargo build --example testapp
mkdir -p ../.demo-rust && cd ../.demo-rust
[ -f .env ] || { echo "APP_KEY=base64:$(openssl rand -base64 32)" > .env; echo "DATABASE_URL=sqlite:demo.sqlite" >> .env; echo "APP_ENV=local" >> .env; }
export SERVER_HOST=127.0.0.1 SERVER_PORT="${PORT:-8775}"
touch demo.sqlite
../rust/target/debug/examples/testapp migrate
exec ../rust/target/debug/examples/testapp serve
