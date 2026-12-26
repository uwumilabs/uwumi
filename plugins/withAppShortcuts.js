const fs = require('fs');
const path = require('path');
const { withAppDelegate, withDangerousMod } = require('@expo/config-plugins');
const { mergeContents } = require('@expo/config-plugins/build/utils/generateCode');
const { themeColor } = require('./withCastDialogTheme');

// Launcher shortcuts (src/modules/app-shortcuts): Android's icons, drawables `shortcut_<icon>`, and iOS's app delegate
// method that receives a tapped one.
const TAG = 'uwumi-app-shortcuts';

// Material Symbols (viewBox 0 -960 960 960), as the app's other icons
const GLYPHS = {
  search:
    'M784-120 532-372q-30 24-69 38t-83 14q-109 0-184.5-75.5T120-580q0-109 75.5-184.5T380-840q109 0 184.5 75.5T640-580q0 44-14 83t-38 69l252 252-56 56ZM380-400q75 0 127.5-52.5T560-580q0-75-52.5-127.5T380-760q-75 0-127.5 52.5T200-580q0 75 52.5 127.5T380-400Z',
  download:
    'M480-320 280-520l56-58 104 104v-326h80v326l104-104 56 58-200 200ZM240-160q-33 0-56.5-23.5T160-240v-120h80v120h480v-120h80v120q0 33-23.5 56.5T720-160H240Z',
  play: 'M320-200v-560l440 280-440 280Z',
};

const BACKGROUND = '#F1F3FA';

const glyphVector = ({ glyph, glyphColor, glyphDp, canvasDp, circleColor }) => {
  const inset = (canvasDp - glyphDp) / 2;
  const radius = canvasDp / 2;
  return [
    '<vector xmlns:android="http://schemas.android.com/apk/res/android"',
    `    android:width="${canvasDp}dp" android:height="${canvasDp}dp" android:viewportWidth="${canvasDp}" android:viewportHeight="${canvasDp}">`,
    ...(circleColor
      ? [
          `  <path android:fillColor="${circleColor}" android:pathData="M${radius},0a${radius},${radius} 0,1 1,0 ${canvasDp}a${radius},${radius} 0,1 1,0 -${canvasDp}Z"/>`,
        ]
      : []),
    `  <group android:scaleX="${glyphDp / 960}" android:scaleY="${glyphDp / 960}" android:translateX="${inset}" android:translateY="${inset + glyphDp}">`,
    `    <path android:fillColor="${glyphColor}" android:pathData="${glyph}"/>`,
    '  </group>',
    '</vector>',
    '',
  ].join('\n');
};

// Android 8 and up: an adaptive icon, which the launcher masks to its own shape and fills edge to edge (a plain icon
// it shrinks inside a circle of its own). Its glyph sits in the 66 dp the mask always shows of the 108 dp canvas
const adaptiveIcon = (name) =>
  [
    '<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">',
    '  <background android:drawable="@color/shortcut_background"/>',
    `  <foreground android:drawable="@drawable/shortcut_${name}_glyph"/>`,
    '</adaptive-icon>',
    '',
  ].join('\n');

const withAndroid = (config) =>
  withDangerousMod(config, [
    'android',
    (config) => {
      const res = path.join(config.modRequest.platformProjectRoot, 'app/src/main/res');
      const glyphColor = themeColor(config.modRequest.projectRoot, 'default-light', 'accent');
      const write = (folder, file, contents) => {
        fs.mkdirSync(path.join(res, folder), { recursive: true });
        fs.writeFileSync(path.join(res, folder, file), contents);
      };
      write(
        'values',
        'shortcut_colors.xml',
        `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n  <color name="shortcut_background">${BACKGROUND}</color>\n</resources>\n`,
      );
      for (const [name, glyph] of Object.entries(GLYPHS)) {
        // Android 7: the glyph on a circle of its own
        write(
          'drawable',
          `shortcut_${name}.xml`,
          glyphVector({ glyph, glyphColor, glyphDp: 28.8, canvasDp: 48, circleColor: BACKGROUND }),
        );
        write('drawable', `shortcut_${name}_glyph.xml`, glyphVector({ glyph, glyphColor, glyphDp: 44, canvasDp: 108 }));
        write('drawable-anydpi-v26', `shortcut_${name}.xml`, adaptiveIcon(name));
      }
      return config;
    },
  ]);

// Expo's scene delegate passes a shortcut that launched the app to this method too, so one override covers both
const withIos = (config) =>
  withAppDelegate(config, (config) => {
    config.modResults.contents = mergeContents({
      tag: TAG,
      src: config.modResults.contents,
      newSrc: [
        '  public override func application(',
        '    _ application: UIApplication,',
        '    performActionFor shortcutItem: UIApplicationShortcutItem,',
        '    completionHandler: @escaping (Bool) -> Void',
        '  ) {',
        '    completionHandler(AppShortcuts.receive(shortcutItem))',
        '  }',
      ].join('\n'),
      anchor: /^\s*var reactNativeFactory: RCTReactNativeFactory\?$/m,
      offset: 1,
      comment: '//',
    }).contents;
    return config;
  });

module.exports = (config) => withIos(withAndroid(config));
