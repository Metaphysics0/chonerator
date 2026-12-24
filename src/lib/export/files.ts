import * as alphaTab from '@coderline/alphatab';
import { type Riff } from '../engine';
import { toAlphaTex } from './alphatex';
import { patchGp7RseSounds } from './gp7-rse-patch';

export function toScore(riff: Riff): alphaTab.model.Score {
  const importer = new alphaTab.importer.AlphaTexImporter();
  importer.initFromString(toAlphaTex(riff), new alphaTab.Settings());
  return importer.readScore();
}

/** Guitar Pro 7/8 file, using Guitar Pro's own clean electric sound rather than General MIDI. */
export function toGuitarPro(riff: Riff): Uint8Array {
  return patchGp7RseSounds(new alphaTab.exporter.Gp7Exporter().export(toScore(riff), new alphaTab.Settings()));
}

export function toMidi(riff: Riff): Uint8Array {
  const file = new alphaTab.midi.MidiFile();
  const handler = new alphaTab.midi.AlphaSynthMidiFileHandler(file, true);
  new alphaTab.midi.MidiFileGenerator(toScore(riff), new alphaTab.Settings(), handler).generate();
  return file.toBinary();
}
