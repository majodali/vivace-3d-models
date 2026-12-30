#!/bin/sh
# Packs what each side is given, into packs/3d.tgz and packs/cadquery.tgz. A builder unpacks one in an empty folder and
# runs ./setup. The tool is one file, made from src/ as it stands, so its sources are not in the way.
# What the builders of comparison 2 were given is in commit 6b24d23.
set -e
cd "$(dirname "$0")"
work=$(mktemp -d)
for side in 3d cadquery; do
  mkdir -p "$work/$side/given" "$work/$side/first" "$work/$side/final" "$work/$side/work" "$work/$side/.tool"
  cp instructions.md tasks.md "$work/$side/"
done

cat sheet-3d.head.md ../../docs/reference.md > "$work/3d/sheet.md"
cp given/*.3d "$work/3d/given/"
npx esbuild ../../src/cli.ts --bundle --platform=node --format=esm --minify --external:./view/build.ts --log-level=warning --outfile="$work/3d/.tool/check.mjs" \
  --banner:js="import{createRequire as r_}from'node:module';import{fileURLToPath as f_}from'node:url';import{dirname as d_}from'node:path';const require=r_(import.meta.url),__filename=f_(import.meta.url),__dirname=d_(__filename);"
cp ../../node_modules/manifold-3d/manifold.wasm "$work/3d/.tool/"

cp sheet-cadquery.md "$work/cadquery/sheet.md"
cp given/*.py "$work/cadquery/given/"
cp show.py solids.py "$work/cadquery/.tool/"

cat > "$work/3d/setup" <<'S'
#!/bin/sh
node "$(dirname "$0")/.tool/check.mjs" check "$(dirname "$0")/given/chest.3d" > /dev/null && echo ready
S
cat > "$work/3d/check" <<'S'
#!/bin/sh
here=$(dirname "$0")
echo "$(date +%s) check $*" >> "$here/.log"
exec node "$here/.tool/check.mjs" check "$@"
S
cat > "$work/cadquery/setup" <<'S'
#!/bin/sh
cd "$(dirname "$0")"
python3 -m venv .tool/env && .tool/env/bin/pip install -q --disable-pip-version-check cadquery==2.8.0 && .tool/env/bin/python .tool/show.py given/chest.py > /dev/null && echo ready
S
cat > "$work/cadquery/show" <<'S'
#!/bin/sh
here=$(dirname "$0")
echo "$(date +%s) show $*" >> "$here/.log"
exec "$here/.tool/env/bin/python" "$here/.tool/show.py" "$@"
S
cat > "$work/cadquery/python" <<'S'
#!/bin/sh
here=$(dirname "$0")
echo "$(date +%s) python $*" >> "$here/.log"
exec "$here/.tool/env/bin/python" "$@"
S
for side in 3d cadquery; do
  cat > "$work/$side/hand-in" <<'S'
#!/bin/sh
cd "$(dirname "$0")"
touch .log notes.md
echo "BEGIN"; tar c --exclude=__pycache__ first final notes.md .log | xz -9 | base64 -w0; echo; echo "END"
S
  chmod +x "$work/$side"/setup "$work/$side"/hand-in
done
chmod +x "$work/3d/check" "$work/cadquery/show" "$work/cadquery/python"
mkdir -p packs
for side in 3d cadquery; do tar c -C "$work/$side" . | gzip -n9 > "packs/$side.tgz"; done
rm -r "$work"
ls -l packs
