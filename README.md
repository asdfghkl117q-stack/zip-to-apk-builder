# ZIP to APK Builder

This project packages HTML/CSS/JavaScript games into an Android WebView APK using GitHub Actions.

## Requirements
- A ZIP containing an `index.html` file and the game's local assets.
- GitHub Actions enabled.
- GitHub Pages enabled only if you want to publish the frontend.

## Build an APK
1. Open the frontend.
2. Select the game's ZIP and enter app details.
3. Download `project.zip` and `build-config.json`.
4. Upload both files to `builder-server/input/` in this repository.
5. Commit the files.
6. Open Actions and wait for **Build Android APK**.
7. Open the successful run and download the `android-apk` artifact.

## Supported projects
HTML, CSS, JavaScript, images, audio and other files that work inside Android WebView.
This does not convert Unity, Godot, native Android, or desktop projects.

## Important
The repository should be private if uploaded game ZIPs or source files must remain private.
The APK produced by the workflow is a debug APK for testing, not a Play Store release.
