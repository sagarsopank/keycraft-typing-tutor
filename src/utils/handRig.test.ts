import test from 'node:test';
import assert from 'node:assert/strict';
import { getKeyInfoForChar, KEY_BY_ID } from '../data/keyboard';
import { computeHandRigPose, HAND_RIG_HOME_REF, KEYBOARD_SYMMETRY_SUM_X } from './handRig';

function dist(a: { x: number; y: number }, b: { x: number; y: number }): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

function localToWorld(
  local: { x: number; y: number },
  shift: { x: number; y: number },
  pivot: { x: number; y: number },
  tiltDeg: number
) {
  const rad = (tiltDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const dx = local.x - pivot.x;
  const dy = local.y - pivot.y;
  return {
    x: shift.x + pivot.x + dx * cos - dy * sin,
    y: shift.y + pivot.y + dx * sin + dy * cos
  };
}

test('handRig enforces realistic human finger length hierarchy & resting symmetry', () => {
  const { LEFT_FINGER_SPECS } = HAND_RIG_HOME_REF;
  const middleLen = LEFT_FINGER_SPECS.L_MIDDLE.restLength;
  const ringLen = LEFT_FINGER_SPECS.L_RING.restLength;
  const indexLen = LEFT_FINGER_SPECS.L_INDEX.restLength;
  const pinkyLen = LEFT_FINGER_SPECS.L_PINKY.restLength;

  assert.ok(middleLen > ringLen, 'Middle finger should be longest');
  assert.ok(ringLen > indexLen, 'Ring finger should be slightly longer than index');
  assert.ok(indexLen > pinkyLen, 'Index finger should be longer than pinky');
  assert.ok(pinkyLen < middleLen * 0.8, 'Pinky should be noticeably shorter than middle');

  // Verify symmetric idle hands around keyboard horizontal axis
  const idle = computeHandRigPose({ keyId: null, shiftId: null, finger: null, targetKey: null }, false);
  assert.equal(idle.left.isActive, false);
  assert.equal(idle.right.isActive, false);

  for (const lf of idle.left.fingers) {
    const suffix = lf.fingerId.slice(2);
    const rf = idle.right.fingers.find((f) => f.fingerId === `R_${suffix}`);
    assert.ok(rf, `Matching right finger R_${suffix}`);
    assert.ok(Math.abs(lf.tip.x + rf!.tip.x - KEYBOARD_SYMMETRY_SUM_X) < 0.2);
    assert.ok(Math.abs(lf.tip.y - rf!.tip.y) < 0.2);
  }
});

test('handRig articulates joints within anatomical reach bounds across all keyboard rows', () => {
  const sampleChars = [
    'a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', ';',
    'q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p',
    'z', 'x', 'c', 'v', 'b', 'n', 'm', ',', '.', '/',
    '1', '5', '6', '0', '-', '=',
    'A', 'F', 'J', 'L', '!', '<', '>', '?'
  ];

  for (const ch of sampleChars) {
    const info = getKeyInfoForChar(ch);
    assert.ok(info.targetKey, `Key lookup exists for ${ch}`);
    const pose = computeHandRigPose(info, false);

    for (const sidePose of [pose.left, pose.right]) {
      assert.ok(Math.abs(sidePose.wristTiltDeg) <= 3.5, `Wrist tilt bounded on ${ch}`);

      // Verify monotonic lateral finger order (no overlapping fingers)
      for (let i = 0; i < sidePose.fingers.length - 1; i++) {
        const cur = sidePose.fingers[i];
        const next = sidePose.fingers[i + 1];
        if (sidePose.side === 'left') {
          assert.ok(cur.tip.x < next.tip.x - 10, `Left fingers stay separated on ${ch}`);
        } else {
          assert.ok(cur.tip.x > next.tip.x + 10, `Right fingers stay separated on ${ch}`);
        }
      }

      // Check segment lengths remain strictly within physiological limits
      for (const f of sidePose.fingers) {
        const mcpToPip = dist(f.mcp, f.pip);
        const pipToDip = dist(f.pip, f.dip);
        const dipToTip = dist(f.dip, f.tip);
        const total = dist(f.mcp, f.tip);
        assert.ok(mcpToPip > 12 && pipToDip > 8 && dipToTip > 7, `Positive segments for ${f.fingerId}`);
        assert.ok(total <= 112, `Prevent rubber stretching on ${f.fingerId} for "${ch}" (got ${total})`);

        if (f.isActive && !info.shiftId) {
          const tipWorld = localToWorld(f.tip, sidePose.shift, sidePose.wristPivot, sidePose.wristTiltDeg);
          assert.ok(
            Math.abs(tipWorld.x - info.targetKey!.x) < 1.5 &&
              Math.abs(tipWorld.y - info.targetKey!.y) < 1.5,
            `Active tip "${f.fingerId}" reaches center of "${ch}"`
          );
        }
      }
    }
  }
});

test('handRig articulates thumbs cleanly for Left & Right Spacebar zones and Shift chords', () => {
  const spaceKey = KEY_BY_ID.get('Space')!;
  const leftSpacePose = computeHandRigPose(
    { keyId: 'Space', shiftId: null, finger: 'L_THUMB', targetKey: spaceKey },
    true
  );
  assert.equal(leftSpacePose.left.thumb.isActive, true);
  assert.equal(leftSpacePose.right.thumb.isActive, false);
  const leftThumbWorld = localToWorld(
    leftSpacePose.left.thumb.tip,
    leftSpacePose.left.shift,
    leftSpacePose.left.wristPivot,
    leftSpacePose.left.wristTiltDeg
  );
  assert.ok(Math.abs(leftThumbWorld.x - 328) < 2);
  assert.ok(Math.abs(leftThumbWorld.y - (spaceKey.y + 3)) < 2);

  const rightSpacePose = computeHandRigPose(
    { keyId: 'Space', shiftId: null, finger: 'R_THUMB', targetKey: spaceKey },
    false
  );
  assert.equal(rightSpacePose.right.thumb.isActive, true);
  assert.equal(rightSpacePose.left.thumb.isActive, false);

  // Shifted uppercase 'A' triggers left pinky for A + right pinky for ShiftRight simultaneously
  const upperAPose = computeHandRigPose(getKeyInfoForChar('A'), false);
  assert.equal(upperAPose.left.isActive, true);
  assert.equal(upperAPose.right.isActive, true);
  assert.equal(upperAPose.left.fingers.find((f) => f.fingerId === 'L_PINKY')?.isActive, true);
  assert.equal(upperAPose.right.fingers.find((f) => f.fingerId === 'R_PINKY')?.isActive, true);
});
