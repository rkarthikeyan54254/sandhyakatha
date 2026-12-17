/** Prospective release gate; full-catalog debt remains visible in the strict audit. */
import {existsSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {renditionParityErrors} from './rendition-parity.mjs';
import {LEGACY_PARITY_SEALS} from './legacy-parity-seal.mjs';
const digest=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
const cache=new Map();

// Keep the published Shorts available while their approved Full editions go live.
// These seals cover the old Short text, timing, review and names used in its text.
// A changed Short must meet the ordinary duration rules.
const retainedNativeShorts = new Map([
 ['hi-IN/birds-eye/v1','dfea1e3d3a6fa091fa90c4d6bc19d00c7c50b9b82140419fe0666de904d3bd4f'],
 ['ta-IN/birds-eye/v1','6734e639dc1beac954b15dc8d5fa3383c66b6bc79c2544cc8df94b34d3f4f229'],
 ['hi-IN/govardhana/v3','a4cf7cb9b01d124d1294e5a73f0c0d97fd5d35a3b88275298aa92ddf08837ac0'],
 ['ta-IN/govardhana/v3','f775722acfb5875fac53bdf50312504794a53bd63a9934c0867d5170dd6d2554'],
 ['hi-IN/hanuman-tail/v1','524f9fd8aab8ccf6cec8f968902d1d4083434a41f315738e25ff15b1ac060c39'],
 ['ta-IN/hanuman-tail/v1','3bebb01251b8a7e89a76c846699528cb186e21e8bcd5bfb35a3bd56a89282c98']
]);

export function isRetainedNativeShort(source,doc){
 const seal=retainedNativeShorts.get(`${doc.locale}/${source.id}/v${source.version}`);
 const short=doc.lengths?.short;
 if(!seal||!short||!doc.lengths.full||doc.storyId!==source.id||doc.sourceVersion!==source.version)return false;
 const terms=new Set(short.blocks.flatMap(block=>Array.from((block.text??'').matchAll(/«([^»]+)»/gu),match=>match[1])));
 const names=Object.fromEntries([...terms].sort().map(term=>[term,doc.displayNames?.[term]]));
 return digest([short,doc.review?.nativeReadAloud?.short,names])===seal;
}

export function isRetainedEnglishShort(story){
 return story.id==='govardhana'&&story.version===3&&!!story.lengths?.short&&
  digest(story.lengths.short)==='3ec60880d5e275aaa69b0d636b716809332904492019a0e301f93c1136dea6c3';
}

function baseline(root){
 if(cache.has(root))return cache.get(root);
 const file=join(root,'content/locale-parity-baseline.json'),entries=existsSync(file)?JSON.parse(readFileSync(file,'utf8')).entries:[];
 if(!Array.isArray(entries))throw Error('Malformed legacy locale parity baseline');
 const map=new Map();
 for(const entry of entries){
  if(!LEGACY_PARITY_SEALS.has(digest(entry)))throw Error('Legacy parity baseline cannot grow or change: '+entry.key);
  if(map.has(entry.key))throw Error('Duplicate legacy parity exception: '+entry.key);
  map.set(entry.key,entry);
 }
 cache.set(root,map);return map;
}
export function legacyParityEntry(root,source,doc){
 const entry=baseline(root).get(`${doc.locale}/${source.id}`);
 return entry&&entry.sourceDigest===digest(source)&&entry.editionDigest===digest(doc)?entry:null;
}
export function releaseRenditionParityErrors(root,source,doc){
 const errors=renditionParityErrors(source,doc,{ retainShortTiming:isRetainedNativeShort(source,doc) });
 const entry=legacyParityEntry(root,source,doc);
 return entry?errors.filter(error=>!entry.errors.includes(error)):errors;
}
export function runtimeRenditionKeys(root,source,doc){
 return Object.keys(legacyParityEntry(root,source,doc)?doc.lengths:source.lengths).sort();
}
