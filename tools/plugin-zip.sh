#!/bin/sh
set -eu

project=$(pwd)
stage=$(mktemp -d)
trap 'rm -rf "$stage"' EXIT HUP INT TERM

plugin="$stage/od-header-controller"
mkdir -p "$plugin/languages"

test -f build/header-controller/block.json
cp -R build includes "$plugin/"
cp od-header-controller.php LICENSE readme.txt CHANGELOG.md "$plugin/"
cp languages/*.mo languages/*.json "$plugin/languages/"

(
	cd "$stage"
	zip -qr od-header-controller.zip od-header-controller
	unzip -tq od-header-controller.zip
)
mv "$stage/od-header-controller.zip" "$project/od-header-controller.zip"
