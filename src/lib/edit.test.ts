import assert from 'node:assert/strict'
import test from 'node:test'
import {deleteAt, deleteBefore, stepLeft, stepRight, wordLeft, wordRight} from './edit.js'

// A string is well-formed when every surrogate is half of a pair.
const wellFormed = (text: string): boolean => {
  for (let i = 0; i < text.length; i++) {
    const unit = text.charCodeAt(i)
    if (unit >= 0xd800 && unit <= 0xdbff) {
      const next = text.charCodeAt(i + 1)
      if (!(next >= 0xdc00 && next <= 0xdfff)) return false
      i++
    } else if (unit >= 0xdc00 && unit <= 0xdfff) {
      return false
    }
  }
  return true
}

// A cursor position is a boundary when it sits between two code points.
const boundary = (text: string, at: number): boolean => {
  if (at <= 0 || at >= text.length) return true
  const low = text.charCodeAt(at)
  const high = text.charCodeAt(at - 1)
  return !(low >= 0xdc00 && low <= 0xdfff && high >= 0xd800 && high <= 0xdbff)
}

const samples = ['🎬abc', 'a🎬b', '🎬🎬', '日本🎬', 'ok', '']

test('a step moves over a whole code point', () => {
  assert.equal(stepLeft('🎬abc', 2), 0)
  assert.equal(stepLeft('a🎬', 3), 1)
  assert.equal(stepRight('🎬abc', 0), 2)
  assert.equal(stepRight('a🎬b', 1), 3)
  // plain characters still move one at a time
  assert.equal(stepLeft('abc', 2), 1)
  assert.equal(stepRight('abc', 1), 2)
  assert.equal(stepLeft('abc', 0), 0)
  assert.equal(stepRight('abc', 3), 3)
})

test('backspace and delete remove a whole code point', () => {
  assert.deepEqual(deleteBefore('🎬abc', 2), {text: 'abc', at: 0})
  assert.deepEqual(deleteBefore('a🎬', 3), {text: 'a', at: 1})
  assert.deepEqual(deleteAt('🎬abc', 0), {text: 'abc', at: 0})
  assert.deepEqual(deleteBefore('abc', 0), {text: 'abc', at: 0})
  assert.deepEqual(deleteAt('abc', 3), {text: 'abc', at: 3})
})

test('editing never leaves half a surrogate pair', () => {
  for (const text of samples) {
    for (let at = 0; at <= text.length; at++) {
      assert.ok(wellFormed(deleteBefore(text, at).text), `backspace at ${at} of ${JSON.stringify(text)}`)
      assert.ok(wellFormed(deleteAt(text, at).text), `delete at ${at} of ${JSON.stringify(text)}`)
    }
  }
})

test('word jumps land on code point boundaries', () => {
  for (const text of samples) {
    for (let at = 0; at <= text.length; at++) {
      assert.ok(boundary(text, wordLeft(text, at)), `wordLeft from ${at} of ${JSON.stringify(text)}`)
      assert.ok(boundary(text, wordRight(text, at)), `wordRight from ${at} of ${JSON.stringify(text)}`)
    }
  }
})
