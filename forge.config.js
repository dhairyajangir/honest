const { FusesPlugin } = require('@electron-forge/plugin-fuses');
const { FuseV1Options, FuseVersion } = require('@electron/fuses');

module.exports = {
    packagerConfig: {
        asar: true,
        // Drop everything that has no business inside the shipped app. Without this,
        // packager copies the whole project directory - lockfile, git metadata, editor
        // config, the macOS-only helper binary on every platform, and so on.
        ignore: [
            /^\/\.git($|\/)/,
            /^\/\.github($|\/)/,
            /^\/docs($|\/)/,
            /^\/tests($|\/)/,
            /^\/\.vscode($|\/)/,
            /^\/\.idea($|\/)/,
            /^\/\.claude($|\/)/,
            /^\/\.agents($|\/)/,
            /^\/cloudflare-billing($|\/)/,
            /^\/scripts($|\/)/,
            /^\/\.env(\..*)?$/,
            /^\/out($|\/)/,
            /^\/dist($|\/)/,
            /^\/\.prettier/,
            /^\/package-lock\.json$/,
            /^\/entitlements\.plist$/,
            /^\/README\.md$/,
            /^\/SETUP\.md$/,
            /^\/OPTIMIZATIONS\.md$/,
            /^\/setup\.(bat|sh)$/,
            /\.map$/,
        ],
        // Strip dev-only packages from the bundled node_modules.
        prune: true,
        // The macOS helpers are Mach-O binaries; there is no point shipping
        // them inside the Windows or Linux builds.
        extraResource: process.platform === 'darwin' ? ['./src/assets/SystemAudioDump', './src/assets/caps-led-darwin', './src/assets/ocr-darwin'] : [],
        name: 'honest',
        appBundleId: 'com.honest.app',
        ...(process.platform === 'linux' ? { executableName: 'honest' } : {}),
        icon: 'src/assets/logo',
    },
    rebuildConfig: {},
    hooks: {
        postPackage: async (_forgeConfig, options) => {
            if (options.platform !== 'darwin') return;
            const { execFileSync } = require('node:child_process');
            const path = require('node:path');
            const identity = process.env.APPLE_SIGNING_IDENTITY || '-';
            const entitlements = path.resolve(__dirname, 'entitlements.plist');
            for (const outputPath of options.outputPaths) {
                const appPath = path.join(outputPath, 'honest.app');
                const args = ['--force', '--deep', '--sign', identity, '--entitlements', entitlements];
                if (identity !== '-') {
                    args.push('--options', 'runtime');
                }
                args.push(appPath);
                execFileSync('codesign', args, { stdio: 'inherit' });
                execFileSync('codesign', ['--verify', '--deep', '--strict', appPath], { stdio: 'inherit' });
            }
        },
    },
    makers: [
        {
            name: '@electron-forge/maker-squirrel',
            platforms: ['win32'],
            config: {
                name: 'honest',
                productName: 'honest',
                shortcutName: 'honest',
                setupIcon: 'src/assets/logo.ico',
                iconUrl: 'https://beinghonest.here/favicon.ico',
                createDesktopShortcut: true,
                createStartMenuShortcut: true,
                // Squirrel's default is no compression; this roughly halves the installer.
                noMsi: true,
                ...(process.env.WINDOWS_CERTIFICATE_FILE
                    ? {
                          certificateFile: process.env.WINDOWS_CERTIFICATE_FILE,
                          certificatePassword: process.env.WINDOWS_CERTIFICATE_PASSWORD || '',
                      }
                    : {}),
            },
        },
        {
            name: '@electron-forge/maker-zip',
            platforms: ['win32'],
        },
        {
            name: '@electron-forge/maker-dmg',
            platforms: ['darwin'],
            config: {
                title: 'HONEST',
                icon: 'src/assets/logo.icns',
                background: 'src/assets/dmg-background.png',
                iconSize: 112,
                contents: opts => [
                    { x: 180, y: 196, type: 'file', path: opts.appPath },
                    { x: 460, y: 196, type: 'link', path: '/Applications' },
                ],
                additionalDMGOptions: {
                    window: {
                        size: { width: 640, height: 380 },
                    },
                },
            },
        },
        {
            name: '@reforged/maker-appimage',
            platforms: ['linux'],
            config: {
                options: {
                    name: 'honest',
                    productName: 'honest',
                    genericName: 'AI Assistant',
                    description: 'honest - Real-time AI assistant for macOS',
                    categories: ['Development', 'Education'],
                    icon: 'src/assets/logo.png',
                },
            },
        },
    ],
    plugins: [
        {
            name: '@electron-forge/plugin-auto-unpack-natives',
            config: {},
        },
        // Fuses are used to enable/disable various Electron functionality
        // at package time, before code signing the application
        new FusesPlugin({
            version: FuseVersion.V1,
            [FuseV1Options.RunAsNode]: false,
            [FuseV1Options.EnableCookieEncryption]: true,
            [FuseV1Options.EnableNodeOptionsEnvironmentVariable]: false,
            [FuseV1Options.EnableNodeCliInspectArguments]: false,
            [FuseV1Options.EnableEmbeddedAsarIntegrityValidation]: true,
            [FuseV1Options.OnlyLoadAppFromAsar]: true,
            // NOTE: GrantFileProtocolExtraPrivileges is deliberately left alone. The UI
            // is loaded over file://, and revoking those privileges drops the page out
            // of a secure context, which breaks getDisplayMedia (i.e. all capture).
        }),
    ],
};
