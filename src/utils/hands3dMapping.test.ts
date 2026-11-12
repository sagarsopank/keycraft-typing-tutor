import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { getKeyInfoForChar } from '../data/keyboard';
import {
  HAND_KEYS,
  HIGHLIGHT_NAMES,
  MAX_STAGE_OFFSET_X,
  MAX_STAGE_OFFSET_Z,
  STAGE_HEIGHT,
  STAGE_WIDTH,
  STAGE_WORLD_SCALE,
  activeKeyInfoToHandKey,
  buildDefaultKeycraftCenters,
  computePoseGroupOffset,
  fitLinearLeastSquares,
  keyPose,
  normalizeKeyInput,
  resolveDualHandPoses
} from './hands3dMapping';

test('all 3D hand assets and glTF pose animations exist locally in public/hands', () => {
  const handsDir = path.resolve(process.cwd(), 'public', 'hands');
  assert.ok(fs.existsSync(path.join(handsDir, 'hand.gltf')), 'hand.gltf missing');
  assert.ok(fs.existsSync(path.join(handsDir, 'base-1.webp')), 'base-1.webp missing');

  for (const name of HIGHLIGHT_NAMES) {
    assert.ok(
      fs.existsSync(path.join(handsDir, `highlight-${name}.png`)),
      `Missing highlight-${name}.png`
    );
  }

  const gltf = JSON.parse(fs.readFileSync(path.join(handsDir, 'hand.gltf'), 'utf8')) as {
    animations: Array<{ name: string }>;
  };
  const clipNames = new Set(gltf.animations.map((a) => a.name));

  assert.ok(clipNames.has('base'));
  assert.ok(clipNames.has('default-left'));
  assert.ok(clipNames.has('default-right'));
  assert.ok(clipNames.has('bottom-row-6-left'));
  assert.ok(clipNames.has('bottom-row-7-right'));

  for (const [key, mapping] of Object.entries(HAND_KEYS)) {
    assert.ok(clipNames.has(mapping.pose), `Missing clip "${mapping.pose}" for key "${key}"`);
  }
});

test('all printable ASCII keys, modifiers, and DOM codes resolve valid poses', () => {
  for (let code = 32; code <= 126; code++) {
    const ch = String.fromCharCode(code);
    const res = keyPose(ch);
    assert.ok(res.pose, `Expected pose for ASCII "${ch}"`);
  }

  for (const special of [
    '\n',
    '\t',
    'Enter',
    'Backspace',
    'Tab',
    'CapsLock',
    'Shift',
    'ShiftLeft',
    'ShiftRight',
    'Control',
    'ControlLeft',
    'ControlRight',
    'Alt',
    'AltLeft',
    'AltRight',
    'Meta',
    'MetaLeft',
    'MetaRight',
    'Escape',
    'Space',
    'KeyF',
    'KeyJ',
    'Digit1',
    'Semicolon',
    'BracketLeft'
  ]) {
    assert.ok(keyPose(special).pose, `Expected pose for "${special}"`);
  }

  assert.equal(normalizeKeyInput('KeyF', false), 'f');
  assert.equal(normalizeKeyInput('KeyF', true), 'F');
  assert.equal(normalizeKeyInput('Digit1', true), '!');
  assert.equal(normalizeKeyInput('Space', false), ' ');
});

test('dual-hand guidance activates opposite Shift pinky for uppercase & shifted symbols and rests when idle', () => {
  // Left-hand uppercase 'F' -> right Shift pinky
  const poseUpperF = resolveDualHandPoses('F');
  assert.equal(poseUpperF.left.poseName, 'home-row-2-left');
  assert.equal(poseUpperF.left.highlight, 'index-full');
  assert.equal(poseUpperF.left.targetKey, 'f');
  assert.equal(poseUpperF.right.poseName, 'bottom-row-7-right');
  assert.equal(poseUpperF.right.highlight, 'pinky-full');
  assert.equal(poseUpperF.right.targetKey, 'ShiftRight');

  // Right-hand shifted '?' -> left Shift pinky
  const poseQuestion = resolveDualHandPoses('?');
  assert.equal(poseQuestion.right.poseName, 'bottom-row-5-right');
  assert.equal(poseQuestion.right.highlight, 'pinky-full');
  assert.equal(poseQuestion.right.targetKey, '/');
  assert.equal(poseQuestion.left.poseName, 'bottom-row-6-left');
  assert.equal(poseQuestion.left.highlight, 'pinky-full');
  assert.equal(poseQuestion.left.targetKey, 'ShiftLeft');

  // Bottom-row keys resolve canonical targetKey for alignment
  for (const ch of ['z', 'x', 'c', 'v', 'b', 'n', 'm', ',', '.', '/']) {
    const res = resolveDualHandPoses(ch);
    const side = HAND_KEYS[ch].side;
    assert.equal(res[side].targetKey, ch);
  }

  // Spacebar keeps resting thumb without targetKey shift
  const poseSpace = resolveDualHandPoses(' ');
  assert.equal(poseSpace.right.poseName, 'default-right');
  assert.equal(poseSpace.right.highlight, 'thumb');
  assert.equal(poseSpace.right.targetKey, null);

  // Integration with Keycraft getKeyInfoForChar
  const activeF = getKeyInfoForChar('F');
  assert.equal(activeKeyInfoToHandKey(activeF), 'F');
  const activeBang = getKeyInfoForChar('!');
  assert.equal(activeKeyInfoToHandKey(activeBang), '!');
  const activeSpace = getKeyInfoForChar(' ');
  assert.equal(activeKeyInfoToHandKey(activeSpace), ' ');
  assert.equal(keyPose(activeKeyInfoToHandKey(activeSpace)).pose?.finger, 'thumb');

  // Idle hands
  const idle = resolveDualHandPoses(activeKeyInfoToHandKey(getKeyInfoForChar(undefined)));
  assert.deepEqual(idle, {
    left: { poseName: 'default-left', highlight: null, targetKey: null },
    right: { poseName: 'default-right', highlight: null, targetKey: null }
  });
});

test('computePoseGroupOffset aligns bottom-row fingertips to key centers and clamps wide modifiers', () => {
  // Bottom-row comma residual (+14.1 stage Y) cancels cleanly into world Z offset
  const commaOffset = computePoseGroupOffset({ x: 593.1, y: 253.6 }, { x: 597.5, y: 239.5 });
  assert.ok(Math.abs(commaOffset.x * STAGE_WORLD_SCALE - 4.4) < 1e-6);
  assert.ok(Math.abs(commaOffset.z * STAGE_WORLD_SCALE - -14.1) < 1e-6);

  // Bottom-row X residual (-7.8 stage Y) pulls hand downward onto X keycap
  const xOffset = computePoseGroupOffset({ x: 236.3, y: 231.7 }, { x: 233.5, y: 239.5 });
  assert.ok(Math.abs(xOffset.x * STAGE_WORLD_SCALE - -2.8) < 1e-6);
  assert.ok(Math.abs(xOffset.z * STAGE_WORLD_SCALE - 7.8) < 1e-6);

  // Wide ShiftLeft residual (+38.9 stage X) is clamped ergonomically
  const shiftOffset = computePoseGroupOffset({ x: 118.9, y: 234.7 }, { x: 80, y: 239.5 });
  assert.ok(Math.abs(shiftOffset.x * STAGE_WORLD_SCALE - -MAX_STAGE_OFFSET_X) < 1e-6);
  assert.ok(Math.abs(shiftOffset.z * STAGE_WORLD_SCALE - 4.8) < 1e-6);

  const largeVertical = computePoseGroupOffset({ x: 100, y: 100 }, { x: 100, y: 200 });
  assert.ok(Math.abs(largeVertical.z * STAGE_WORLD_SCALE - MAX_STAGE_OFFSET_Z) < 1e-6);
});

test('buildDefaultKeycraftCenters maps Keycraft keyboard geometry into 3D stage bounds', () => {
  const centers = buildDefaultKeycraftCenters();
  for (const k of ['q', 'f', 'j', 'p', '1', '0', ' ', ';', 'ShiftLeft', 'ShiftRight']) {
    assert.ok(centers[k], `Expected stage center for "${k}"`);
    assert.ok(centers[k].x > 0 && centers[k].x < STAGE_WIDTH);
    assert.ok(centers[k].y > 0 && centers[k].y < STAGE_HEIGHT);
  }

  assert.ok(centers.a.x < centers.f.x && centers.f.x < centers.j.x && centers.j.x < centers.l.x);
  assert.ok(centers['1'].y < centers.q.y && centers.q.y < centers.f.y && centers.f.y < centers.v.y);
  assert.ok(centers.v.y < centers[' '].y);
});

test('fitLinearLeastSquares fits valid points and guards degenerate sets', () => {
  const fit = fitLinearLeastSquares([
    [0, 10],
    [2, 20],
    [4, 30]
  ]);
  assert.ok(fit);
  assert.ok(Math.abs(fit[0] - 5) < 1e-6);
  assert.ok(Math.abs(fit[1] - 10) < 1e-6);

  assert.equal(fitLinearLeastSquares([]), null);
  assert.equal(fitLinearLeastSquares([[1, 2]]), null);
  assert.equal(
    fitLinearLeastSquares([
      [3, 10],
      [3, 20]
    ]),
    null
  );
});
