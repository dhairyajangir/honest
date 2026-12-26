const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const assistantSource = fs.readFileSync(path.join(__dirname, '..', 'src', 'components', 'views', 'AssistantView.js'), 'utf8');

test('AssistantView action bar buttons support hover preview without focus-stealing clicks and sticky click defaults', () => {
    for (const action of ['autowrite', 'copy', 'teleprompter', 'shorter', 'bullets', 'simpler']) {
        assert.ok(
            assistantSource.includes(`_onActionHoverEnter('${action}')`) ||
                assistantSource.includes(`_onActionHoverEnter("${action}")`),
            `Missing hover enter handler for ${action}`
        );
        assert.ok(
            assistantSource.includes(`_onActionHoverLeave('${action}')`) ||
                assistantSource.includes(`_onActionHoverLeave("${action}")`),
            `Missing hover leave handler for ${action}`
        );
    }

    assert.ok(assistantSource.includes('_toggleLockedFormat('));
    assert.ok(assistantSource.includes('updateConfig('));
    assert.ok(
        assistantSource.includes("'defaultAnswerFormat'") || assistantSource.includes('"defaultAnswerFormat"')
    );
    assert.ok(assistantSource.includes('_isTeleprompterVisible()'));
    assert.ok(assistantSource.includes('_formatAnswerPreview('));
    assert.ok(assistantSource.includes('_getDisplayedResponse()'));
});

test('CHANGELOG includes v1.5.13 and v1.5.14', () => {
    const changelog = fs.readFileSync(path.join(__dirname, '..', 'CHANGELOG.md'), 'utf8');
    assert.ok(changelog.includes('v1.5.13'));
    assert.ok(changelog.includes('v1.5.14'));
});
