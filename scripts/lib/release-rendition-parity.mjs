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
// A rewritten Short must meet the ordinary duration rules.
const retainedNativeShorts = new Map([
 ['hi-IN/birds-eye/v1','dfea1e3d3a6fa091fa90c4d6bc19d00c7c50b9b82140419fe0666de904d3bd4f'],
 ['ta-IN/birds-eye/v1','6734e639dc1beac954b15dc8d5fa3383c66b6bc79c2544cc8df94b34d3f4f229'],
 ['hi-IN/govardhana/v3','a4cf7cb9b01d124d1294e5a73f0c0d97fd5d35a3b88275298aa92ddf08837ac0'],
 ['ta-IN/govardhana/v3','f775722acfb5875fac53bdf50312504794a53bd63a9934c0867d5170dd6d2554'],
 ['hi-IN/hanuman-tail/v1','524f9fd8aab8ccf6cec8f968902d1d4083434a41f315738e25ff15b1ac060c39'],
 ['ta-IN/hanuman-tail/v1','3bebb01251b8a7e89a76c846699528cb186e21e8bcd5bfb35a3bd56a89282c98'],
 ['hi-IN/hanuman-ring-sita/v2','bf861decb81e0fd521ef03f33fa3327da1aec1c77fdf66b2b6641ebc9da72c3d'],
 ['hi-IN/sampati-words/v2','db9773afdda38ed215ac3f421409b4d9f049c1ecd23bba658289c04827b6cec1'],
 ['hi-IN/valmiki-first-shloka/v3','d70f365a828ed674e260d43bca2e431bff093ba7fa230a9bec771e3619568eb6'],
 ['hi-IN/vibhishana-crosses/v2','5c9b772b73558cb8184efb149db4bab80a702b5b16db6881722c15d725ceeb0d'],
 ['ta-IN/hanuman-ring-sita/v2','cf25569616b567ff00dec9c48dacc4efca8c1c4c94bc2d853e49ff5c2931a810'],
 ['ta-IN/sampati-words/v2','6cef384a659c4f8b843efaec331bf0f7d9b9f82d7bf06ede584e0c6b02434010'],
 ['ta-IN/valmiki-first-shloka/v3','42fef0b61524186b72068b114f79434c2c9baeac265150022d390b049c2b9404'],
 ['ta-IN/vibhishana-crosses/v2','6beacdba4c0815a421cc3c417e46679722d80ab398491cc24d8fc28bee6b9475'],
 ['hi-IN/bharata-sandals/v2','85ed011cbe3cef46e1acff29922e30027d0779ab4d581c76ab587a3136ed949a'],
 ['hi-IN/jatayu-last-flight/v1','d4d4ffe61a2af8339929aaf7f1487026522f59e1e49451a73cf81ea152406646'],
 ['hi-IN/rama-returns/v2','09dec7003ce8328de76d5d1f5a5b7a3d758936c118d1425cc2f007fa4a64bb79'],
 ['hi-IN/shravana-baskets/v3','a741cf7fd556140fb5000d041295308b593a2202ac372ff96fe4e491d07ed72b'],
 ['ta-IN/bharata-sandals/v2','e0633d422e09f47559591a171fd93ce8a92d7010b42a96a46005bcf9062f3eca'],
 ['ta-IN/jatayu-last-flight/v1','66350d6b3d38503a5905b41412f9f6bd3099b29e9c52dac005be22c0e48757c2'],
 ['ta-IN/rama-returns/v2','96737f7150d5816c9906af3cc71b79080cfe4495e2a8ff4fd9236931705a1a2c'],
 ['ta-IN/shravana-baskets/v3','6508fb50a59bb287d936fedb67355f4eeda2bb9b0bbfe3b7d41053d6073aa7da'],
 ['hi-IN/guha-boatman/v2','341c869239f96b2e22aec99f6b236a8bcb31bb62640885f34a8e05540631b190'],
 ['hi-IN/hanuman-reminded/v1','96a00ca6f3bf851efe9751f913ae7a777789f5f2120a002b8d3811196508f69b'],
 ['hi-IN/shabari-berries/v3','598d556e0ef12a67544ae129b48f9e12a969ff645275f07ad84368d877d92a78'],
 ['hi-IN/squirrel-setu/v1','1184a1d4c38861c1e0ca6c2ad292e23d419324c5bb054a8f112f6731aa9c7421'],
 ['ta-IN/guha-boatman/v2','958e9f05bb8e39df399fed2a2b4032cdc6bf9f57af5a2da216e69a7742893594'],
 ['ta-IN/hanuman-reminded/v1','e3359557fe7dca1f0029a1a9e93b158fba0c24dfe05d0787b15d8f46ba4f318a'],
 ['ta-IN/shabari-berries/v3','4df5717852ad483b47be71ed94ed9f3a9351b8afcdb11f4d8594dcfa2934d5b9'],
 ['ta-IN/squirrel-setu/v1','cb6c1d1eb65c08bc4a4b1efb0fd6fe1abb3320a76ba3fee0dfeda2dc51b3f0fd'],
 ['hi-IN/abhimanyu-spiral/v2','f82cb9b88f0d6f7cb0481560ef2f10d6c566bf340396666f41adbff42649ed6d'],
 ['hi-IN/ekalavya-thumb/v1','4131bb88aa09683efe67d61471a186aaf1d91e12d9bc3d6cfe84515793f67770'],
 ['hi-IN/karna-armour/v1','e1ea45b49c0195456306b8f4c6ee42dbc247bfcf1cf9a45b6ae47cd39fd12f95'],
 ['ta-IN/abhimanyu-spiral/v2','e7e8bf9ad9b616bb51bde2dc32db6f92fed0d826c748ee9658cbe84755c71dd5'],
 ['ta-IN/ekalavya-thumb/v1','e1c20c92f54ce3cb8f23fb599bdaec7ae8e944a39cfad39e32c0c730e90b6040'],
 ['ta-IN/karna-armour/v1','e30e42ab6658b2e0d76fde312c0d234c7da327133c441700b15a5fd6627ce15f'],
 // The lake Shorts carry the prior timings after the Nakula/Sahadeva name correction.
 ['hi-IN/yaksha-lake/v3','4c65f1713dae5520ddf102289555e4356e02b26bc26d96b2b9c8c7bdefaceff6'],
 ['ta-IN/yaksha-lake/v3','e136b8ee928159ca4246d3f53b429c36dd31cdde783008533251e22fbaf58e3f'],
 ['hi-IN/ambarisha-waits/v2','43376a2111ce7f4efd76e80ad6d4c6f9923a7edf3c1198261ef3f58343920568'],
 ['hi-IN/bhrigu-vishnu/v2','cf5c967d61a993b41237b8c4820e46d3dbcd95ca680c5984deebaac687e29bf3'],
 ['hi-IN/ganesha-circles/v3','6737e223251c075adcac20593edb98bf28f313541c2707a4b73804a8de5d29a2'],
 ['hi-IN/parvati-decides/v3','c959f27a7e1051a1b41bdbb6f3fcb122a7546a9dc289e472da83183c4cf18f3e'],
 ['hi-IN/vamana-three-steps/v2','669d40c930aae870e132e32a95682fc0df60183d7079a344e4b72c13ca3dcc64'],
 ['ta-IN/ambarisha-waits/v2','eb26a2f30580f52d7bb67249bddf0d00730aa2e7066392c01d7c820cbeddc0d7'],
 ['ta-IN/bhrigu-vishnu/v2','bb316a7c567afe467f4af6d6ed29fb01e2f620459427f85a63b3e9ac0ec900f9'],
 ['ta-IN/ganesha-circles/v3','047133895cc077ced7c6aa17e8c44955513fea383cffd89a718d06f859d5223a'],
 ['ta-IN/parvati-decides/v3','c2028ec10e41117e82d29de5c5480334ee40b91af2d24e1dc2894751dc124d92'],
 ['ta-IN/vamana-three-steps/v2','52d884e8a568b01c9454a26aacb679c97f7b2896dbb0ad8cec85fb8ef593eb39'],
 ['hi-IN/bharata-fawn/v3','7a1d50ffd81121322b7fd6c53ed81b968fb87511c0ebed331fbeb5f7355d42fb'],
 ['hi-IN/markandeya-leaf/v2','cf6bc3f4405a6c1626e9de806bab9e8781c49851dbf1bd258a316d36cff9af16'],
 ['hi-IN/narakasura/v3','c375772065a75f0da231ef6be886cafe349d42df0e146521c96a71c45280ff31'],
 ['hi-IN/prithu-earth-cow/v3','1012df858840d0bca93d7a1806786fcf287fb7d32751b96b251a14d5e310359e'],
 ['hi-IN/rantideva-water/v3','ae9dddcc706e02f86c3eea5e98890eb1ca7efddd42f6f845e5a7947def8674b8'],
 ['ta-IN/bharata-fawn/v3','7ac33c4824e3160cca9faa6393c7e592e636cec5aeafbfc7ee5078adae402fb3'],
 ['ta-IN/markandeya-leaf/v2','cd6dbd1694256e974e8ff1228493dc469ca658525872fc3b53cb81b3074ab0d6'],
 ['ta-IN/narakasura/v3','3865ee91ddf5a5d53d62ce47a29b6e2a5ba77934bbeaa8b47284d96c14351772'],
 ['ta-IN/prithu-earth-cow/v3','de6b2b9b3486737c6f8278eedc81017fb8fb60228959f95a0d3ce21cadcd4861'],
 ['ta-IN/rantideva-water/v3','1560e40995f1bee61a64f6a15bc05cab42f9fe396094b29e4749c760a3745826'],
 ['hi-IN/churning-ocean/v3','1121e5704b16717b05dac9a979911601c731133e9d15f84b5fd74eb50d430095'],
 ['hi-IN/dhruva-still/v3','e8d1ac01224ef83d25c49f534c9355f19ad034d6629fe7895f49db2fa538fa9e'],
 ['hi-IN/gajendra-lake/v3','4264e32ed8c2006bdd963f67f873d22d51f93b675dea5109d7a6cf9b21d18422'],
 ['hi-IN/prahlada-pillar/v3','a3b8194402af9e57885b1129ae4d179e62540183dfa36ea9a77b7eb94ffe1e94'],
 ['hi-IN/sudama-poha/v3','64370137d632a33adf5b1e7572a7555786a8e4fe828df711560786137c1fbbd7'],
 ['ta-IN/churning-ocean/v3','1bd2b9b645dc969a460040ef0e4858af380ab1d07e15f0d7cbc26cd871506bc6'],
 ['ta-IN/dhruva-still/v3','a7dec4571ced70be26ef153479044840f7f7acf70bc4338c77e4a01cb6823a0a'],
 ['ta-IN/gajendra-lake/v3','b7e05de99f555523f5740f68b109f666c719485d90295e44de616c8dda35bc31'],
 ['ta-IN/prahlada-pillar/v3','cf805960c8b62cd874f26fa3e1be38b88400f5b7ea898baeeec514f11498f040'],
 ['ta-IN/sudama-poha/v3','115abf755d90f1fbaa8ed752a71684a6357c1b33b04c52d334e50093ad2283a0'],
 ['hi-IN/damayanti-choice/v2','19ba3b3b8c210d4a3d7a22ebc4b2fdc37dfc66d09be62fd4272a53562dd5f16b'],
 ['hi-IN/krishna-embassy/v2','3821713235e38a19930fc8f0a8e2597f4040311f73ca7b59ff5bab8cdff3e602'],
 ['hi-IN/kunti-and-karna/v1','6aaf145d31786a9263ba6220379472eb3e146d2d464b446bc7e5b46d4ac68d18'],
 ['hi-IN/savitri-yama/v2','9b9ed68de7c7879d046f20e2752e5dcce46c80e28ada3a21f0e4cb60e0b6c41a'],
 ['hi-IN/yudhishthira-dog/v1','67062f5823a071b002ac14e7b61a7d530c8edb5475a0541241d9b64c773c6feb'],
 ['ta-IN/damayanti-choice/v2','e340a365ae9be56278309a8862bb6c429d57f1cbafad2ec9e239b862be657e1f'],
 ['ta-IN/krishna-embassy/v2','619ecdc9481dfda975dbd182dd79029d24a72a5762125abfcaac468b1bf402d0'],
 ['ta-IN/kunti-and-karna/v1','42eda51a230acdbe3ffd3169f9d8774c49ada4163b928f5ac141b9e55cdf4789'],
 ['ta-IN/savitri-yama/v2','f31704c091e9035ffda4c76239ee90589c293d540ef4769216a74013845eaac1'],
 ['ta-IN/yudhishthira-dog/v1','5afa19ea3563e51147e4a4252e94f7cf92c19c6620922f53bd6f62f25968864e']
]);

export function isRetainedNativeShort(source,doc){
 const seal=retainedNativeShorts.get(`${doc.locale}/${source.id}/v${source.version}`);
 const short=doc.lengths?.short;
 if(!seal||!short||!doc.lengths.full||doc.storyId!==source.id||doc.sourceVersion!==source.version)return false;
 const terms=new Set(short.blocks.flatMap(block=>Array.from((block.text??'').matchAll(/«([^»]+)»/gu),match=>match[1])));
 const names=Object.fromEntries([...terms].sort().map(term=>[term,doc.displayNames?.[term]]));
 return digest([short,doc.review?.nativeReadAloud?.short,names])===seal;
}

const retainedEnglishShorts = new Map([
 ['govardhana/v3','3ec60880d5e275aaa69b0d636b716809332904492019a0e301f93c1136dea6c3'],
 ['guha-boatman/v2','eb8800629fc99fd850d0ba739cba67af6b216b4cd6fb17ad5263ea330442f651'],
 ['rama-returns/v2','91e644df89d5c4281b70651e0ab6a7911033c2386a16ebeeaf7169103b78f9fc']
]);

export function isRetainedEnglishShort(story){
 const seal=retainedEnglishShorts.get(`${story.id}/v${story.version}`);
 return !!seal&&!!story.lengths?.short&&digest(story.lengths.short)===seal;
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
