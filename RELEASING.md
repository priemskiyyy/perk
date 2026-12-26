# Releasing the packages

All packages share one version line. Each has its own GitHub release tag, and one publishing workflow serves them all. Pushes and verification runs publish nothing.

The release tag uses the package name without its scope: `<name>-v<version>`, for example `perk-revenuecat-v0.1.0` for `@priemskiyyy/perk-revenuecat`. The publish workflow resolves the package from the tag, verifies its metadata and changelog entry, runs the test workflows, and publishes the verified tarball from `.artifacts/release/<package>/` with provenance after checking its checksum. It publishes the tarball that was tested, not a rebuild. Prereleases use the `next` dist-tag, and stable releases use `latest`.

Publish `@priemskiyyy/perk` first, then `@priemskiyyy/perk-react` and the adapters. Dependents declare the matching minor as a peer dependency, so a dependent published before the core cannot be installed. `@priemskiyyy/perk-server` and `@priemskiyyy/perk-cli` also wait until Relay and Dock are on npm.

## Prepare a release

1. Update the package versions and their entries in `CHANGELOG.md` together. Date the entries, because `Unreleased` blocks publishing. An entry's heading is `## <package> <version> - <date>`, and `verify:release` parses it literally.
2. Run `pnpm check:release`. It needs no credentials, no device and no provider account.
3. Merge into `main` and check GitHub Actions on that revision.
4. Create a GitHub release with the package's tag. Mark prerelease versions as prereleases.
5. Approve the publish job in the GitHub `npm` environment once its verification jobs pass.

Do not reuse a published version. Prepare a new patch version and changelog entry for a release fix.

## What the release checks do not cover

No adapter runs against its provider's backend or on a device in continuous integration. Before a stable release of an adapter, run it by hand in a real application against a sandbox project on iOS and Android: an identity switch, an offline cached grant, a manual refresh, a purchase and a restore update, and a late callback after dispose. Say in the release notes what you ran.

## npm trusted publishers

All packages use the GitHub owner `priemskiyyy`, repository `perk`, workflow `publish.yml` and environment `npm`. Trusted publishing uses GitHub's short-lived OIDC identity, so the repository needs no npm token.

The first publication of a new package requires an authenticated npm maintainer, because the package must exist before its trusted publisher can be configured. Publish the verified tarball from its artifact directory, then register the workflow. Do not create a GitHub release for that same version afterward.

```sh
npm login
cd .artifacts/release/@priemskiyyy/perk
shasum -a 256 -c SHA256SUMS
npm publish priemskiyyy-perk-<version>.tgz --access public --tag latest
```

After the publish, register the trusted publisher, then require two-factor authentication and disallow tokens for the package. The workflow publishes through OIDC, which that setting does not affect. `npm trust` needs npm 11.15 or later. Older versions leave out the permission the registry requires and fail with a bare `400 Bad Request`.

```sh
npm trust github @priemskiyyy/perk --file publish.yml --repository priemskiyyy/perk --environment npm --allow-publish
npm access set mfa=publish @priemskiyyy/perk
```
