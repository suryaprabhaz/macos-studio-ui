const assert = require('node:assert/strict');
const fs = require('node:fs');
const test = require('node:test');
const { runInNewContext } = require('node:vm');

test('search, cancel, apply, preserve accent, report failure', async () => {
  const handlers = new Map(), applied = [], errors = [];
  let choose = false, fail = false;
  const api = {
    commands: {registerCommand(id, fn) { handlers.set(id, fn); return {dispose(){}}; }},
    window: {
      showQuickPick(items, options) {
        assert.equal(options.matchOnDetail, true);
        assert.match(items[0].description, /Active/);
        return choose ? items[0] : undefined;
      },
      showInformationMessage(){},
      showErrorMessage(text){ errors.push(text); }
    }
  };
  const moduleExports = {};
  runInNewContext(fs.readFileSync('dist/commands/index.js','utf8'), {
    exports: moduleExports,
    require(name){ assert.equal(name,'vscode'); return api; }
  });
  moduleExports.registerCommands({subscriptions:[]}, {
    getAllPresets(){return [{name:'macOS Dark',themeLabel:'Dark',description:'Dim editor'}];},
    async applyPreset(...args) { if (fail) throw Error('Settings unavailable'); applied.push(args); }
  }, {getState(){return {enabled:true, activePreset:'macOS Dark', accentColor:'appleBlue'};}});
  const select = handlers.get('aeroui.selectPreset');
  await select();
  assert.equal(applied.length,0);
  choose = true;
  await select();
  assert.deepEqual(applied,[['macOS Dark','appleBlue']]);
  fail = true;
  await select();
  assert.match(errors[0], /Settings unavailable/);
});
