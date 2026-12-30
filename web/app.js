import {renderRacing,bindRacing,updateRacingClocks} from './racing-ui.js';
import {renderClanSiegePreview,bindClanSiegePreview} from './clan-siege-ui.js?v=20261230-natal-missions-v1';
const API_BASE = window.location.origin;
const WEB_BUILD_ID='alpha-siege-v5-20261108';
const WEB_ASSET_ID='alpha-web-reboot-20261230-natal-missions-v1';
// O servidor aceita lances apenas quando este build V5 está presente.
const TOKEN_KEY = 'alphaWebTokenV1';
const SWITCH_PENDING_KEY = 'alphaWebIdentitySwitchPendingV1';
const CHARACTER_KEY = 'alphaWebCharacterV1';

const ui = {
  token: localStorage.getItem(TOKEN_KEY) || '',
  catalog: null,
  data: null,
  extras: null,
  extrasFetchedAt: 0,
  eventCenter: null,
  eventCenterFetchedAt: 0,
  eventCenterLoading: false,
  eventCenterError: '',
  eventTab: 'active',
  natalTab: 'shop',
  lastResult: null,
  lootReveal: null,
  page: 'home',
  auction: null,
  bingoV2: null,
  bingoV2Loading: false,
  bingoV2Busy: false,
  racing: null,
  racingFetchedAt: 0,
  racingLoading: false,
  racingBusy: false,
  racingTab: 'garage',
  racingTier: 'rua',
  racingTrack: 'cidade',
  racingStrategy: 'equilibrada',
  racingTarget: '',
  racingLast: null,
  siege: null,
  siegePreviewAction: null,
  siegeFetchedAt: 0,
  siegeLoading: false,
  siegeBusy: false,
  siegeError: '',
  auctionError: '',
  auctionLoading: false,
  auctionSubmitting: false,
  auctionAmount: '',
  auctionClockOffset: 0,
  petTab: 'owned',
  petTeamDraft: null,
  petTeamPickerSlot: 0,
  petTeamPickerQuery: '',
  petTeamPickerFilter: 'all',
  petTeamPickerSort: 'power',
  petTeamPreview: null,
  petTeamPreviewKey: '',
  petTeamPreviewRequest: 0,
  petTeamSaving: false,
  inventoryTab: 'weapons',
  inventorySection: 'equipment',
  inventoryStoneItem: '',
  enchantQuote:null,enchantLoading:false,enchantBusy:false,enchantError:'',
  stoneSaleDraft: {},
  stoneSaleBusy: false,
  forgeOptions: null,
  forgeLoading: false,
  forgeBusy: false,
  forgeError: '',
  inventorySearch: '',
  inventoryTabsScrollLeft: 0,
  contractData: null,
  contractLoading: false,
  relicStatus: null,
  lootSaleBusy: false,
  duelTarget: '',
  characterId: localStorage.getItem(CHARACTER_KEY) || 'rei-alpha',
  raidTimer: null,
  raidLevel: null,
  selectedRaidLevel: null,
  bossTimer: null,
  syncing: false,
  bossPolling: false,
  bossLiveVersion: '',
  lastFullSyncAt: 0,
  avatarUrl: '',
  avatarFetchedAt: 0
};

const navItems = [
  ['home','⌂','Início'],
  ['racing','🏎️','Garagem Alpha'],
  ['character','🧙','Personagem'],
  ['pets','🐾','Pets'],
  ['inventory','🎒','Inventário'],
  ['shop','🏪','Loja'],
  ['contracts','📜','Contratos'],
  ['raids','⚔️','Raids'],
  ['boss','👹','Boss'],
  ['events','🎉','Eventos'],
  ['auction','🔨','Leilão'],
  ['duels','⚔️','Duelos'],
  ['social','🥊','Social'],
  ['market','📣','Mercado'],
  ['clan','🛡️','Clã'],
  ['games','🎮','Minigames'],
  ['activities','⏳','Atividades'],
  ['progression','📈','Progressão'],
  ['rankings','🏆','Rankings'],
  ['economy','💰','Economia'],
  ['loans','💳','Empréstimos']
];

const speciesEmoji = {
  cachorro:'🐶',gato:'🐱',coelho:'🐰',papagaio:'🦜',hamster:'🐹',tartaruga:'🐢',coruja:'🦉',
  raposa:'🦊',golfinho_celestial:'🐬',lobo:'🐺',moreia_sombria:'🐍',aguia:'🦅',gaviao:'🦅',
  panda:'🐼',tubarao_abissal:'🦈',guepardo:'🐆',tigre:'🐯',polvo_arcano:'🐙',
  gazela_mistica:'🦌',leao:'🦁',cervo_mistico:'🦌',orca_guerra:'🐋',cavalo_guerra:'🐎',
  unicornio:'🦄',baleia_colossal:'🐋',dragao:'🐉',golem_ancestral:'🪨',urso_runico:'🐻',
  colosso_cristal:'💎',salamandra_infernal:'🔥',dragao_vulcanico:'🐲',fenix_fogo:'🔥',
  corvo_abissal:'👁️',lobo_abismo:'🌑',fenix_gelo:'❄️',rinoceronte_titanico:'🦏',
  guardiao_obsidiana:'🗿',leviata_gelo:'🌊',cerbero_carmesim:'🩸',tigre_lunar:'🌙',
  imperador_abissal:'👑',leao_solar:'☀️',grifo_celestial:'✨',fenix_celestial:'🌟',
  serpente_cosmica:'🌌',dragao_corrompido:'☠️',fenix_alpha:'👑'
};



const OFFICIAL_ART_SHEET='/assets/official-art-sheet.jpg?v=alpha-final-20261006';
const OFFICIAL_ART_W=1536;
const OFFICIAL_ART_H=1024;

// Folha corrigida gerada especificamente para os assets que estavam errados no jogo.
const FIXED_ART_SHEET='/assets/alpha-fixed-art.webp?v=alpha-fixed-20261007-2';
const FIXED_ART_W=1200;
const FIXED_ART_H=1200;

// Itens sem equivalente correto no atlas oficial usam células exclusivas.
// As três folhas foram auditadas na ordem abaixo e não contêm texto ou UI.
const ITEM_ART_SHEETS=[
  '/assets/alpha-item-weapons.webp?v=alpha-items-20261007-1',
  '/assets/alpha-item-armors.webp?v=alpha-items-20261007-1',
  '/assets/alpha-item-specials.webp?v=alpha-items-20261007-1'
];
const ITEM_ART_W=1024;
const ITEM_ART_H=1024;
const COLLAB_ITEM_ART_SHEETS=[
  '/assets/pecados-weapons.webp?v=20261023-1',
  '/assets/pecados-armors.webp?v=20261023-1'
];
const COLLAB_ITEM_ART_W=1774;
const COLLAB_ITEM_ART_H=887;
const COLLAB_ITEM_SPRITES={
  'collab-lostvayne':[0,0,0,443,443],'collab-courechouse':[0,444,0,443,443],
  'collab-rhitta':[0,887,0,443,443],'collab-chastiefol':[0,1331,0,443,443],
  'collab-gideon':[0,0,444,443,443],'collab-herritt':[0,444,444,443,443],
  'collab-aldan':[0,887,444,443,443],
  'collab-armadura-meliodas':[1,0,0,443,443],'collab-armadura-ban':[1,444,0,443,443],
  'collab-armadura-escanor':[1,887,0,443,443],'collab-armadura-king':[1,1331,0,443,443],
  'collab-armadura-diane':[1,0,444,443,443],'collab-armadura-gowther':[1,444,444,443,443],
  'collab-armadura-merlin':[1,887,444,443,443]
};

const EVENT_ITEM_ART_SHEETS=[
  {url:'/assets/raid-weapons.webp?v=20261023-1',w:1536,h:1024},
  {url:'/assets/raid-armors.webp?v=20261023-1',w:1536,h:1024},
  {url:'/assets/event-gear.webp?v=20261023-1',w:1254,h:1254},
  {url:'/assets/event-relics.webp?v=20261023-1',w:1254,h:1254},
  {url:'/assets/raid-keys.webp?v=20261023-1',w:1254,h:1254},
  {url:'/assets/final-items.webp?v=20261023-1',w:1774,h:887}
];
const EVENT_RELIC_IDS=[
  'insignia_eco_ancestral','insignia_tita_ancestral','insignia_guardiao_ruptura',
  'insignia_nem_cirurgia_derrubou_lenda','insignia_matador_titas','insignia_sete_pecados',
  'titulo_conquistador_pecados','essencia_pecado_preguica','essencia_pecado_gula',
  'essencia_pecado_ganancia','essencia_pecado_inveja','essencia_pecado_luxuria',
  'essencia_pecado_ira','essencia_pecado_soberba','fragmento_caos','coroa_abissal'
];
const EVENT_ITEM_SPRITES={
  lamina_caos:[0,0,0,512,512],machado_tita:[0,512,0,512,512],
  foice_abismo:[0,1024,0,512,512],espada_aurora:[0,0,512,512,512],
  exterminadora_eclipse:[0,512,512,512,512],
  couraca_caos:[1,0,0,512,512],armadura_tita_ancestral:[1,512,0,512,512],
  manto_abismo_eterno:[1,1024,0,512,512],armadura_aurora:[1,0,512,512,512],
  armadura_deus_eclipse:[1,512,512,512,512],
  elmo_aurora:[2,0,0,627,627],elmo_soberano_golem:[2,627,0,627,627],
  elmo_labirinto_alpha:[2,0,627,627,627],bota_jp_aquiles:[2,627,627,627,627],
  ...Object.fromEntries(EVENT_RELIC_IDS.map((id,i)=>[id,[3,(i%4)*313.5,Math.floor(i/4)*313.5,313.5,313.5]])),
  chave_raid_60:[4,0,0,627,627],chave_raid_65:[4,627,0,627,627],
  chave_raid_70:[4,0,627,627,627],essencia_eclipse:[4,627,627,627,627],
  pocao_pet_full:[5,0,0,887,887],fragmento_universal_raid:[5,887,0,887,887]
};

// Consumíveis, caixas e pergaminho que ainda usavam recortes pequenos da folha antiga.
const FINAL_ITEM_ART_SHEET='/assets/final-consumables.webp?v=20261023-1';
const FINAL_ITEM_ART_W=1280;
const FINAL_ITEM_ART_H=1280;
const FINAL_ITEM_SPRITES={
  pocao_p:[0,0,320,320],pocao_m:[320,0,320,320],
  pocao_g:[640,0,320,320],elixir_supremo:[960,0,320,320],
  pocao_pet_comum:[0,320,320,320],pocao_pet_rara:[320,320,320,320],
  pocao_pet_epica:[640,320,320,320],pocao_pet_suprema:[960,320,320,320],
  caixa_sorte:[0,640,320,320],caixa_rara:[320,640,320,320],
  caixa_epica:[640,640,320,320],caixa_lendaria:[960,640,320,320],
  pergaminho_reclassificacao:[0,960,320,320]
};

const ITEM_DEDICATED_SPRITES={
  'item-espada-madeira':[0,0,0,256,256],
  'item-espada-ferro':[0,256,0,256,256],
  'item-espada-aco':[0,512,0,256,256],
  'item-machado-guerra':[0,768,0,256,256],
  'item-katana-sombria':[0,0,256,256,256],
  'item-espada-flamas':[0,256,256,256,256],
  'item-sabre-runico':[0,512,256,256,256],
  'item-lamina-cacador':[0,768,256,256,256],
  'item-espada-guardiao':[0,0,512,256,256],
  'item-lanca-solar':[0,256,512,256,256],
  'item-garras-vazio':[0,512,512,256,256],
  'item-excalibur':[0,768,512,256,256],
  'item-katana-divina':[0,0,768,256,256],

  'item-armadura-aco':[1,0,0,256,256],
  'item-armadura-samurai':[1,256,0,256,256],
  'item-armadura-cavaleiro':[1,512,0,256,256],
  'item-armadura-dragao':[1,768,0,256,256],
  'item-armadura-bastiao':[1,0,256,256,256],
  'item-manto-runico':[1,256,256,256,256],
  'item-couraca-guardiao':[1,512,256,256,256],
  'item-manto-fenix':[1,768,256,256,256],
  'item-couraca-vulcanica':[1,0,512,256,256],
  'item-armadura-vazio':[1,256,512,256,256],
  'item-armadura-golem':[1,512,512,256,256],
  'item-armadura-divina':[1,768,512,256,256],
  'item-coroa-madrugada':[1,0,768,256,256],
  'item-colete-vital':[1,256,768,256,256],
  'item-couraca-predador':[1,512,768,256,256],
  'item-armadura-colosso':[1,768,768,256,256],

  'item-bota-cacador':[2,0,0,256,256],
  'item-bota-relampago':[2,256,0,256,256],
  'item-bota-celestial':[2,512,0,256,256],
  'item-energetico-pet':[2,768,0,256,256],
  'item-pocao-ressurreicao':[2,0,256,256,256],
  'item-selo-guardiao':[2,256,256,256,256],
  'item-oleo-sombras':[2,512,256,256,256],
  'item-elixir-disciplina':[2,768,256,256,256],
  'item-elixir-sombras':[2,0,512,256,256],
  'item-pergaminho-experiencia':[2,256,512,256,256],
  'item-pergaminho-virtude':[2,512,512,256,256],
  'item-tomo-proibido':[2,768,512,256,256],
  'item-escama-vulcanica':[2,0,768,256,256],
  'item-nucleo-alpha-corrompido':[2,256,768,256,256],
  'item-insignia-eclipse':[2,512,768,256,256],
  'item-marca-insone':[2,768,768,256,256]
};

// Artes exclusivas dos pets especiais/endgame. Uma única spritesheet evita
// dezenas de downloads sem reaproveitar a identidade visual entre espécies.
const COLLAB_PET_ART_SHEET='/assets/pecados-heroes.webp?v=20261023-1';
const COLLAB_PET_ART_W=2172;
const COLLAB_PET_ART_H=724;
const COLLAB_PET_SPRITES={
  pecado_meliodas:[2,20,306,500],pecado_ban:[312,20,306,500],
  pecado_escanor:[623,20,306,500],pecado_king:[933,20,306,500],
  pecado_diane:[1243,20,306,500],pecado_gowther:[1553,20,306,500],
  pecado_merlin:[1864,20,306,500]
};

// Retratos de Raid e evento, conferidos na ordem de cada folha.
const RAID_PET_SHEETS=[
  {url:'/assets/raid-pets-10-30.webp?v=20261023-1',w:1440,h:1080},
  {url:'/assets/raid-pets-30-65.webp?v=20261023-1',w:1440,h:1080},
  {url:'/assets/raid-pets-65-70.webp?v=20261023-1',w:1080,h:1080},
  {url:'/assets/event-pets.webp?v=20261023-1',w:720,h:360}
];
const RAID_PET_SPRITES={
  golem_ancestral:[0,0,0,360,360],colosso_cristal:[0,360,0,360,360],
  salamandra_infernal:[0,720,0,360,360],dragao_vulcanico:[0,1080,0,360,360],
  fenix_fogo:[0,0,360,360,360],corvo_abissal:[0,360,360,360,360],
  lobo_abismo:[0,720,360,360,360],fenix_gelo:[0,1080,360,360,360],
  rinoceronte_titanico:[0,0,720,360,360],guardiao_obsidiana:[0,360,720,360,360],
  leviata_gelo:[0,720,720,360,360],cerbero_carmesim:[0,1080,720,360,360],
  tigre_lunar:[1,0,0,360,360],imperador_abissal:[1,360,0,360,360],
  leao_solar:[1,720,0,360,360],dragao_corrompido:[1,1080,0,360,360],
  fenix_alpha:[1,0,360,360,360],fera_caos:[1,360,360,360,360],
  guardiao_caos:[1,720,360,360,360],serafim_caotico:[1,1080,360,360,360],
  oraculo_caos:[1,0,720,360,360],fenix_caos:[1,360,720,360,360],
  pantera_profundezas:[1,720,720,360,360],guardiao_abissal:[1,1080,720,360,360],
  dragao_trono:[2,0,0,360,360],oraculo_coroa:[2,360,0,360,360],
  esfinge_mares:[2,720,0,360,360],lobo_eclipse:[2,0,360,360,360],
  sentinela_eclipse:[2,360,360,360,360],dragao_solar_eclipse:[2,720,360,360,360],
  fenix_eclipse:[2,0,720,360,360],avatar_primordial:[2,360,720,360,360],
  raposa_astral:[2,720,720,360,360],
  morcego_madrugada:[3,0,0,360,360],camaleao_lendario:[3,360,0,360,360]
};

const COLLECTION_PET_ART_SHEET='/assets/final-collection-pets.webp?v=20261023-1';
const COLLECTION_PET_ART_W=1440;
const COLLECTION_PET_ART_H=480;
const COLLECTION_PET_SPRITES={
  cachorro:[0,0,480,480],lobo:[480,0,480,480],leao:[960,0,480,480]
};

const PREMIUM_PET_ART_SHEET='/assets/alpha-special-pets.webp?v=alpha-special-pets-20261007-3';
const PREMIUM_PET_ART_W=1200;
const PREMIUM_PET_ART_H=900;
const PREMIUM_PET_SPRITES={
  'pet-special-oraculo_pedra':[0,0,300,300],
  'pet-special-pantera_vulcanica':[300,0,300,300],
  'pet-special-espectro_abissal':[600,0,300,300],
  'pet-special-kraken_aco':[900,0,300,300],
  'pet-special-esfinge_titanica':[0,300,300,300],
  'pet-special-quimera_abissal':[300,300,300,300],
  'pet-special-paladino_astral':[600,300,300,300],
  'pet-special-lince_celestial':[900,300,300,300],
  'pet-special-arcanjo_eclipse':[0,600,300,300],
  'pet-special-colosso_alpha':[300,600,300,300],
  'pet-special-oraculo_alpha':[600,600,300,300]
};

const FIXED_SPRITES={
  'fixed-urso-runico':[0,0,400,400],
  'fixed-bota-leve':[400,0,400,400],
  'fixed-bota-vento':[800,0,400,400],
  'fixed-armadura-couro':[0,400,400,400],
  'fixed-armadura-ferro':[400,400,400,400],
  'fixed-olho-abissal':[800,400,400,400],
  'fixed-nucleo-pedra':[0,800,400,400],
  'fixed-essencia-abissal':[400,800,400,400],
  'fixed-nucleo-tita':[800,800,400,400]
};

// Recortes da arte final aprovada. Cada viewBox mostra a peça inteira dentro
// do card, sem esticar e sem usar object-fit: cover.
const CLASS_ART_SHEETS=[
  '/assets/classes-warrior-archer.webp?v=20261023-1',
  '/assets/classes-paladin-necromancer.webp?v=20261023-1',
  '/assets/classes-druid-samurai.webp?v=20261023-1'
];
const CLASS_PORTRAITS={
  'char-warrior':[0,0,0,512,768],
  'char-assassin':[0,512,0,512,768],
  'char-mage':[0,0,768,512,768],
  'char-archer':[0,512,768,512,768],
  'char-paladin':[1,0,0,512,768],
  'char-berserker':[1,512,0,512,768],
  'char-monk':[1,0,768,512,768],
  'char-necromancer':[1,512,768,512,768],
  'char-druid':[2,0,0,512,768],
  'char-samurai':[2,512,0,512,768]
};

const RAID_BOSS_ART_SHEET='/assets/raid-bosses-60-70.webp?v=20261023-1';
const RAID_BOSS_SPRITES={
  'raid-60':[0,0,480,480],
  'raid-65':[480,0,480,480],
  'raid-70':[960,0,480,480]
};
const RAID_BOSS_LEVELS=new Set([10,15,20,25,30,40,50,60,65,70]);

const OFFICIAL_SPRITES={

  // 15 pets finais
  'pet-dog':[10,250,90,121],
  'pet-panda':[103,250,94,121],
  'pet-turtle':[200,250,91,121],
  'pet-eagle':[294,250,93,121],
  'pet-phoenix':[390,250,92,121],
  'pet-crow':[485,250,91,121],
  'pet-dragon':[579,250,101,121],
  'pet-fox':[683,250,96,121],
  'pet-tiger':[782,250,95,121],
  'pet-panther':[880,250,98,121],
  'pet-orca':[981,250,105,121],
  'pet-leviathan':[1089,250,98,121],
  'pet-shark':[1190,250,108,121],
  'pet-golem':[1301,250,105,121],
  'pet-infernal-wolf':[1409,250,119,121],

  // 7 Raids + Boss comum + Superboss
  'raid-10':[10,425,174,135],
  'raid-15':[187,425,152,135],
  'raid-20':[342,425,163,135],
  'raid-25':[508,425,152,135],
  'raid-30':[663,425,152,135],
  'raid-40':[818,425,169,135],
  'raid-50':[990,425,169,135],
  'boss-common':[1167,434,136,126],
  'boss-super':[1311,434,215,126],

  // Poções do jogador
  'potion-small':[10,617,74,67],
  'potion-medium':[87,617,67,67],
  'potion-large':[155,617,68,67],
  'potion-elixir':[226,617,67,67],

  // Poções de pet
  'pet-potion-small':[306,617,68,67],
  'pet-potion-medium':[377,617,68,67],
  'pet-potion-large':[447,617,68,67],
  'pet-potion-elixir':[518,617,69,67],

  // Caixas
  'box-luck':[594,617,85,67],
  'box-rare':[681,617,87,67],
  'box-epic':[770,617,88,67],
  'box-legendary':[860,617,87,67],

  // Chaves de Raid
  'key-10':[947,617,47,67],
  'key-15':[995,617,47,67],
  'key-20':[1043,617,47,67],
  'key-25':[1091,617,47,67],
  'key-30':[1139,617,47,67],
  'key-40':[1187,617,47,67],
  'key-50':[1235,617,47,67],

  // Materiais
  'material-alpha':[1296,617,57,67],
  'material-abyss':[1355,617,57,67],
  'material-ancestral':[1413,617,57,67],
  'material-celestial':[1472,617,61,67],

  // Armas
  'weapon-eclipse':[11,744,75,90],
  'weapon-abyss':[89,744,75,90],
  'weapon-trident':[167,744,75,90],
  'weapon-scythe':[245,744,75,90],
  'weapon-hammer':[323,744,75,90],
  'weapon-bow':[401,744,75,90],

  // Armaduras
  'armor-abyss':[490,744,76,90],
  'armor-titan':[568,744,76,90],
  'armor-celestial':[646,744,76,90],
  'armor-leviathan':[724,744,76,90],
  'armor-obsidian':[802,744,76,90],
  'armor-chaos':[880,744,80,90],

  // Itens especiais
  'special-summon':[983,744,86,90],
  'special-soul':[1072,744,86,90],
  'special-up':[1161,744,86,90],
  'special-scroll':[1250,744,86,90],
  'special-ticket':[1339,744,86,90],
  'special-essence':[1428,744,97,90],

  // Cenários - somente a cena, sem cortar personagens/objetos
  'bg-shop':[10,902,129,86],
  'bg-inventory':[142,902,127,86],
  'bg-arena':[272,902,130,86],
  'bg-raid':[405,902,130,86],
  'bg-boss':[538,902,132,86],
  'bg-result':[673,902,132,86],
  'bg-abilities':[807,902,163,86],

  // Efeitos - ícone isolado; fundo preto desaparece por screen blend
  'fx-normal':[985,902,68,82],
  'fx-critical':[1058,902,69,82],
  'fx-heal':[1133,902,71,82],
  'fx-boss':[1210,902,71,82],
  'fx-skill':[1287,902,73,82],
  'fx-buff':[1365,902,72,82],
  'fx-debuff':[1443,902,83,82]
};

function artSprite(key,className,alt){
  const portrait=CLASS_PORTRAITS[key];
  if(portrait){
    const sheet=CLASS_ART_SHEETS[portrait[0]];
    return '<svg class="official-art class-portrait-art '+esc(className||'')+'" viewBox="'+portrait.slice(1).join(' ')+'" preserveAspectRatio="xMidYMid meet" role="img" aria-label="'+esc(alt||key)+'">'+
      '<image href="'+sheet+'" x="0" y="0" width="1024" height="1536" preserveAspectRatio="none"></image></svg>';
  }
  const raidBoss=RAID_BOSS_SPRITES[key];
  if(raidBoss){
    return '<svg class="official-art raid-boss-art '+esc(className||'')+'" viewBox="'+raidBoss.join(' ')+'" preserveAspectRatio="xMidYMid meet" role="img" aria-label="'+esc(alt||key)+'">'+
      '<image href="'+RAID_BOSS_ART_SHEET+'" x="0" y="0" width="1440" height="480" preserveAspectRatio="none"></image></svg>';
  }
  const fixed=FIXED_SPRITES[key];
  const b=fixed||OFFICIAL_SPRITES[key];
  if(!b) return '';
  const sheet=fixed?FIXED_ART_SHEET:OFFICIAL_ART_SHEET;
  const width=fixed?FIXED_ART_W:OFFICIAL_ART_W;
  const height=fixed?FIXED_ART_H:OFFICIAL_ART_H;
  return '<svg class="official-art '+esc(className||'')+'" viewBox="'+b.join(' ')+'" preserveAspectRatio="xMidYMid meet" role="img" aria-label="'+esc(alt||key)+'">'+
    '<image href="'+sheet+'" x="0" y="0" width="'+width+'" height="'+height+'" preserveAspectRatio="none"></image>'+
  '</svg>';
}

const CHARACTER_ART=[
  {id:'warrior',name:'Guerreiro',role:'Guerreiro',sprite:'char-warrior',desc:'Linha de frente equilibrada e agressiva.'},
  {id:'assassin',name:'Assassino',role:'Assassino',sprite:'char-assassin',desc:'Visual sombrio, veloz e preciso.'},
  {id:'mage',name:'Mago',role:'Mago',sprite:'char-mage',desc:'Energia arcana e presença de alto impacto.'},
  {id:'archer',name:'Arqueiro',role:'Arqueiro',sprite:'char-archer',desc:'Agilidade e combate à distância.'},
  {id:'paladin',name:'Paladino',role:'Paladino',sprite:'char-paladin',desc:'Armadura nobre e estilo defensivo.'},
  {id:'berserker',name:'Berserker',role:'Berserker',sprite:'char-berserker',desc:'Força bruta e visual de ataque pesado.'},
  {id:'monk',name:'Monge',role:'Monge',sprite:'char-monk',desc:'Combate disciplinado e corpo a corpo.'},
  {id:'necromancer',name:'Necromante',role:'Necromante',sprite:'char-necromancer',desc:'Magia sombria e aura abissal.'},
  {id:'druid',name:'Druida',role:'Druida',sprite:'char-druid',desc:'Natureza ancestral e magia verde.'},
  {id:'samurai',name:'Samurai',role:'Samurai',sprite:'char-samurai',desc:'Precisão, disciplina e lâmina oriental.'}
];


const COLLAB_HERO_ART={
  pecado_meliodas:{name:'Meliodas',portrait:'chara01',symbol:'🐉',role:'Atacante'},
  pecado_diane:{name:'Diane',portrait:'chara04',symbol:'🛡️',role:'Defensora'},
  pecado_ban:{name:'Ban',portrait:'chara05',symbol:'🦊',role:'Lutador'},
  pecado_king:{name:'King',portrait:'chara06',symbol:'🪽',role:'Suporte'},
  pecado_gowther:{name:'Gowther',portrait:'chara07',symbol:'🎯',role:'Controlador'},
  pecado_merlin:{name:'Merlin',portrait:'chara08',symbol:'🔮',role:'Maga'},
  pecado_escanor:{name:'Escanor',portrait:'chara09',symbol:'☀️',role:'Atacante'}
};
function activePlayableHero(){
  return (Array.isArray(ui.data?.heroes)?ui.data.heroes:[]).find(h=>h.active&&h.owned)||null;
}
// Retratos da collab usam a folha WebP moderna do Work; não retomamos links externos antigos.
function characterVisual(ch,className){
  if(!ch?.isHero)return artSprite(ch.sprite,className,ch.name);
  return petCroppedSprite(ch.id,(className||'')+' collab-modern-portrait',ch.name);
}

const PET_NATIVE_SPRITES={
  cachorro:'pet-dog',
  tartaruga:'pet-turtle',
  aguia:'pet-eagle',
  panda:'pet-panda',
  tubarao_abissal:'pet-shark',
  tigre:'pet-tiger',
  orca_guerra:'pet-orca',
  dragao:'pet-dragon',
  golem_ancestral:'pet-golem'
};

const PET_SPECIES_EMOJI={
  rena_noel_20261225:'🦌',
  cachorro:'🐕',gato:'🐈',coelho:'🐇',papagaio:'🦜',hamster:'🐹',tartaruga:'🐢',coruja:'🦉',
  raposa:'🦊',golfinho_celestial:'🐬',lobo:'🐺',moreia_sombria:'🐍',aguia:'🦅',gaviao:'🦅',
  panda:'🐼',tubarao_abissal:'🦈',guepardo:'🐆',tigre:'🐯',polvo_arcano:'🐙',
  gazela_mistica:'🦌',leao:'🦁',cervo_mistico:'🦌',orca_guerra:'🐋',cavalo_guerra:'🐎',
  unicornio:'🦄',baleia_colossal:'🐋',dragao:'🐉',
  golem_ancestral:'🗿',urso_runico:'🐻',colosso_cristal:'💎',oraculo_pedra:'🗿',
  salamandra_infernal:'🔥',dragao_vulcanico:'🐉',fenix_fogo:'🔥',pantera_vulcanica:'🐆',
  corvo_abissal:'🐦‍⬛',lobo_abismo:'🐺',fenix_gelo:'❄️',espectro_abissal:'👻',
  rinoceronte_titanico:'🦏',guardiao_obsidiana:'🗿',leviata_gelo:'🐉',kraken_aco:'🐙',
  esfinge_titanica:'🦁',cerbero_carmesim:'🐺',tigre_lunar:'🐯',imperador_abissal:'🦈',
  quimera_abissal:'🐉',paladino_astral:'🛡️',leao_solar:'🦁',grifo_celestial:'🦅',
  fenix_celestial:'🔥',lince_celestial:'🐈',arcanjo_eclipse:'🪽',serpente_cosmica:'🐍',
  dragao_corrompido:'🐉',fenix_alpha:'🔥',colosso_alpha:'🗿',oraculo_alpha:'🔮',kitsune:'🦊'
};

function selectedCharacter(){
  const legacy={ 'rei-alpha':'warrior','guardiao-onix':'paladin','sentinela-azul':'mage' };
  const server=(ui.data&&ui.data.combatProfile&&ui.data.combatProfile.class_applied)?ui.data.combatProfile.class_id:'';
  const id=server || legacy[ui.characterId] || ui.characterId;
  return CHARACTER_ART.find(x=>x.id===id)||CHARACTER_ART[0];
}
function classRule(id){
  return ((ui.catalog&&ui.catalog.classes)||[]).find(x=>x.id===id)||null;
}
function signedStat(value,label){
  const n=Number(value||0);
  return (n>=0?'+':'')+num(n)+' '+label;
}
const PET_IMAGE_ASSETS={
  rena_noel_20261225:'/assets/pet-portraits/rena_noel_20261225.svg',
  gato:'/assets/pets/gato.webp',
  raposa:'/assets/pets/raposa.webp',
  kitsune:'/assets/pets/kitsune.webp',
  lobo:'/assets/pets/lobo.webp',
  aguia:'/assets/pets/aguia.webp',
  tigre:'/assets/pets/tigre.webp',
  leao:'/assets/pets/leao.webp',
  dragao:'/assets/pets/dragao.webp',
  // A versão anterior continha uma baleia em vez de um tubarão. Usa a arte verificada do atlas.
  polvo_arcano:'/assets/pets/polvo-arcano.webp',
  baleia_colossal:'/assets/pets/baleia-colossal.webp',
  // Retrato completo, com asas e patas dentro do enquadramento.
  grifo_celestial:'/assets/pets/grifo-celestial-v2.webp',
  // A versão anterior estava desfocada. A Fênix de Gelo usa o sprite oficial com paleta de gelo.
  fenix_celestial:'/assets/pets/fenix-celestial-v2.webp',
  serpente_cosmica:'/assets/pets/serpente-cosmica.webp',
  cervo_aurora_viva:'/assets/pets/cervo_aurora_viva.webp',
  guardiao_nucleo_vital:'/assets/pets/guardiao_nucleo_vital.webp',
  quimera_rubra:'/assets/pets/quimera_rubra.webp',
  serafim_vida_abissal:'/assets/pets/serafim_vida_abissal.webp',
  leviata_eternidade:'/assets/pets/leviata_eternidade.webp',
  corcel_espectral_halloween:'/assets/pets/corcel_espectral_halloween.webp',
  manticora_eclipse_20261030:'/assets/pets/manticora_eclipse_20261030.webp',
  guaxinim_errante_20261027:'/assets/pets/guaxinim_errante_20261027.webp',
  onca_eclipse_20261026:'/assets/pets/onca_eclipse_20261026.webp',
  lince_astral:'/assets/pets/lince_astral.webp',
  raposa_astral:'/assets/pets/raposa_astral.webp'
};

function petExactImage(species){
  const s=String(species||'').toLowerCase();
  if(PET_IMAGE_ASSETS[s]) return PET_IMAGE_ASSETS[s];
  // Variantes possuem sua própria arte vetorial ou sprite, jamais a arte base de outra espécie.
  return '';
}
function petSpriteKey(species){
  const s=String(species||'').toLowerCase();
  return PET_NATIVE_SPRITES[s]||'';
}
function petSpeciesFallback(species,className,label){
  const s=String(species||'').toLowerCase();
  const emoji=PET_SPECIES_EMOJI[s]||'🐾';
  return '<div class="pet-species-fallback '+esc(className||'')+'" role="img" aria-label="'+esc(label||petSpeciesName(s))+'">'+
    '<span aria-hidden="true">'+emoji+'</span><small>'+esc(label||petSpeciesName(s))+'</small></div>';
}
function petCroppedSprite(key,className,label){
  const collection=COLLECTION_PET_SPRITES[key];
  const raid=RAID_PET_SPRITES[key];
  const collab=COLLAB_PET_SPRITES[key];
  const premium=PREMIUM_PET_SPRITES[key];
  const fixed=FIXED_SPRITES[key];
  const b=collection||(raid?raid.slice(1):(collab||premium||fixed||OFFICIAL_SPRITES[key]));
  if(!b) return '';
  const raidSheet=raid?RAID_PET_SHEETS[raid[0]]:null;
  const sheet=collection?COLLECTION_PET_ART_SHEET:(raidSheet?raidSheet.url:(collab?COLLAB_PET_ART_SHEET:(premium?PREMIUM_PET_ART_SHEET:(fixed?FIXED_ART_SHEET:OFFICIAL_ART_SHEET))));
  const sw=collection?COLLECTION_PET_ART_W:(raidSheet?raidSheet.w:(collab?COLLAB_PET_ART_W:(premium?PREMIUM_PET_ART_W:(fixed?FIXED_ART_W:OFFICIAL_ART_W))));
  const sh=collection?COLLECTION_PET_ART_H:(raidSheet?raidSheet.h:(collab?COLLAB_PET_ART_H:(premium?PREMIUM_PET_ART_H:(fixed?FIXED_ART_H:OFFICIAL_ART_H))));
  const x=Number(b[0]),y=Number(b[1]),w=Number(b[2]),h=Number(b[3]);
  const sizeX=(sw/w)*100;
  const sizeY=(sh/h)*100;
  const posX=sw===w?0:(x/(sw-w))*100;
  const posY=sh===h?0:(y/(sh-h))*100;
  return '<div class="pet-cropped-art '+esc(className||'')+'" role="img" aria-label="'+esc(label||key)+'" '+
    'style="aspect-ratio:'+w+'/'+h+';background-image:url(\''+esc(sheet)+'\');background-size:'+sizeX+'% '+sizeY+'%;background-position:'+posX+'% '+posY+'%"></div>';
}
function petSpeciesName(species){
  const s=String(species||'').toLowerCase();
  if(s==='rena_noel_20261225')return 'Rena de Noel';
  const row=catalogPets().find(x=>String(x.species||'').toLowerCase()===s);
  const raw=String(row?.label||row?.name||titleCase(s));
  return raw.replace(/^[^\p{L}\p{N}]+/u,'').trim()||titleCase(s);
}
// Essas ilustrações representam exatamente a espécie nominal; não são
// posições aleatórias das antigas folhas de monstros genéricos.
const PET_VERIFIED_VECTOR_ASSETS=new Set(["coelho","papagaio","hamster","coruja","golfinho_celestial","moreia_sombria","gaviao","guepardo","gazela_mistica","cervo_mistico","cavalo_guerra","unicornio","colosso_cristal","salamandra_infernal","rinoceronte_titanico","guardiao_obsidiana","cerbero_carmesim","fenix_gelo","fenix_alpha","dragao_corrompido","imperador_abissal","leviata_gelo","lobo_abismo","golem_ancestral","corvo_abissal","tubarao_abissal","tigre_lunar","leao_solar","fenix_fogo","dragao_vulcanico","rinoceronte","colosso_alpha","serpente_cosmica"]);
const VERIFIED_RAID_PET_SPRITES={
  urso_runico:'fixed-urso-runico'
};
function petVisualMarkup(species,className='pet-official-art'){
  const s=String(species||'').toLowerCase();
  const label=petSpeciesName(s);
  if(COLLAB_PET_SPRITES[s]) return petCroppedSprite(s,className+' pet-collab-art pet-primary-art',label);
  const exclusive='pet-special-'+s;
  // Onze retratos do atlas premium foram verificados visualmente, célula por célula.
  if(PREMIUM_PET_SPRITES[exclusive]){
    return petCroppedSprite(exclusive,className+' pet-primary-art',label);
  }
  if(COLLECTION_PET_SPRITES[s]) return petCroppedSprite(s,className+' pet-primary-art',label);
  // Artes individuais verificadas têm preferência sobre desenhos substitutos.
  // Os dois webps rotulados como Corvo e Tubarão foram removidos após auditoria.
  const img=petExactImage(s);
  if(img){
    return '<div class="pet-art-stack">'+
      petSpeciesFallback(s,className+' pet-image-fallback',label)+
      '<img class="pet-exact-art '+esc(className)+' pet-primary-art" src="'+esc(img)+'?v=pet-exclusives-20261105-1" alt="'+esc(label)+'" loading="lazy" '+
      'onload="this.parentElement.classList.add(\'pet-art-loaded\')" onerror="this.remove()"></div>';
  }

  if(RAID_PET_SPRITES[s]) return petCroppedSprite(s,className+' pet-primary-art',label);

  // Para espécies comuns sem retrato fotográfico verificado, usa o SVG próprio.
  if(PET_VERIFIED_VECTOR_ASSETS.has(s)){
    const svg='/assets/pet-portraits/'+s+'.svg';
    return '<div class="pet-art-stack pet-vector-stack">'+
      petSpeciesFallback(s,className+' pet-image-fallback',label)+
      '<img class="pet-vector-art '+esc(className)+' pet-primary-art" src="'+esc(svg)+'?v=pet-portraits-20261006-2" alt="'+esc(label)+'" loading="lazy" '+
      'onload="this.parentElement.classList.add(\'pet-art-loaded\')" onerror="this.remove()"></div>';
  }

  const key=VERIFIED_RAID_PET_SPRITES[s]||petSpriteKey(s);
  if(key) return petCroppedSprite(key,className+' pet-primary-art',label);

  // Último recurso para espécies futuras que ainda não possuem assets.
  return petSpeciesFallback(s,className,label);
}
// QA usa o mesmo renderizador da coleção e do Time Pet.
window.alphaPetArtAudit=Object.freeze({render:petVisualMarkup});
function raidSpriteKey(level,name){
  const lv=Number(level||0);
  return RAID_BOSS_LEVELS.has(lv)?'raid-'+lv:'';
}
function bossSpriteKey(name,mode){
  const n=String(name||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const m=String(mode||'').toLowerCase();
  if(n.includes('ladrao')||n.includes('novembro')||m==='weekly'||n.includes('superboss')) return 'boss-super';
  if(n.includes('seraf')) return 'raid-40';
  if(n.includes('corromp')) return 'raid-50';
  if(n.includes('vulcan')||n.includes('dragao')) return 'raid-15';
  if(n.includes('abiss')) return 'raid-20';
  if(n.includes('cristal')) return 'raid-30';
  return 'boss-common';
}
function combatArenaMarkup(enemyName,kind,level,mode){
  const ch=selectedCharacter();
  const enemyKey=kind==='raid'?raidSpriteKey(level,enemyName):bossSpriteKey(enemyName,mode);
  const key=kind==='raid'?'raid-'+Number(level):'boss';
  return '<div class="combat-arena" data-combat-arena="'+key+'">'+
    '<div class="combat-fighter player" data-combat-player>'+artSprite(ch.sprite,'combat-character-art',ch.name)+'<span>'+esc(ch.name)+'</span></div>'+
    '<div class="combat-vs">VS</div>'+
    '<div class="combat-fighter enemy" data-combat-enemy>'+artSprite(enemyKey,'combat-enemy-art',enemyName||'Inimigo')+'<span>'+esc(enemyName||'Inimigo')+'</span></div>'+
    '<div class="combat-fx" data-combat-fx></div>'+
  '</div>';
}
function raidArenaMarkup(raid,state){
  if(state&&state.status==='active') return combatArenaMarkup(raid.name,'raid',raid.level);
  return '<div class="raid-art-showcase">'+artSprite(raidSpriteKey(raid.level,raid.name),'raid-showcase-art',raid.name)+'</div>';
}
function combatDamage(result){
  if(!result||typeof result!=='object') return 0;
  const keys=['damage','totalDamage','dealtDamage','playerDamage','roundDamage','damageDealt'];
  for(const k of keys){
    const v=Number(result[k]);
    if(Number.isFinite(v)&&v>0) return v;
  }
  for(const arrKey of ['attacks','log','hits']){
    const arr=result[arrKey];
    if(Array.isArray(arr)){
      const v=arr.reduce((s,x)=>s+Number((x&&((x.damage??x.dmg)??0))||0),0);
      if(v>0) return v;
    }
  }
  if(result.result&&typeof result.result==='object') return combatDamage(result.result);
  return 0;
}
function combatIncomingDamage(result){
  if(!result||typeof result!=='object') return 0;
  const direct=Number(result.bossDamage||0);
  if(direct>0) return direct;
  if(Array.isArray(result.events)){
    return result.events.filter(x=>x&&x.type==='boss').reduce((sum,x)=>sum+Number(x.damage||0),0);
  }
  return 0;
}
function combatWasCritical(result){
  if(!result||typeof result!=='object') return false;
  if(result.pet&&result.pet.crit) return true;
  if(result.crit===true) return true;
  return Array.isArray(result.events)&&result.events.some(x=>x&&x.type==='hit'&&x.crit);
}

function animateCombatImpact(kind,result,level){
  const key=kind==='raid'?'raid-'+Number(level):'boss';
  const arena=document.querySelector('[data-combat-arena="'+key+'"]');
  if(!arena) return;
  const player=arena.querySelector('[data-combat-player]');
  const enemy=arena.querySelector('[data-combat-enemy]');
  const fx=arena.querySelector('[data-combat-fx]');
  if(!player||!enemy) return;
  const dealt=combatDamage(result);
  const incoming=combatIncomingDamage(result);
  const critical=combatWasCritical(result);
  const healed=Number(result&&result.petSkillHeal&&result.petSkillHeal.heal||result&&result.autoHeal&&result.autoHeal.heal||0);

  for(const el of [player,enemy,arena]) el.classList.remove('attack','hit','counter','impact','critical-impact');
  if(fx) fx.innerHTML='';
  void arena.offsetWidth;
  arena.classList.add('impact');
  if(critical) arena.classList.add('critical-impact');
  player.classList.add('attack');

  window.setTimeout(()=>{
    enemy.classList.add('hit');
    if(fx){
      fx.innerHTML=
        '<div class="combat-effect outgoing">'+artSprite(critical?'fx-critical':'fx-normal','fx-art',critical?'Dano crítico':'Dano normal')+
        '<span class="damage-float '+(critical?'critical':'')+'">'+(critical?'CRÍTICO ':'')+(dealt>0?'-'+num(dealt):'💥')+'</span></div>';
    }
  },150);

  if(incoming>0){
    window.setTimeout(()=>{
      enemy.classList.add('counter');
      player.classList.add('hit');
      if(fx){
        fx.innerHTML+=
          '<div class="combat-effect incoming-fx">'+artSprite('fx-boss','fx-art','Ataque do Boss')+
          '<span class="damage-float incoming">-'+num(incoming)+'</span></div>';
      }
    },560);
  }

  if(healed>0){
    window.setTimeout(()=>{
      if(fx){
        fx.innerHTML+=
          '<div class="combat-effect heal-fx">'+artSprite('fx-heal','fx-art','Cura')+
          '<span class="heal-float">+'+num(healed)+'</span></div>';
      }
    },830);
  }

  window.setTimeout(()=>{
    for(const el of [player,enemy,arena]) el.classList.remove('attack','hit','counter','impact','critical-impact');
    if(fx) fx.innerHTML='';
  },1450);
}

const $ = s => document.querySelector(s);
const esc = value => String(value == null ? '' : value)
  .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
const money = value => new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL',maximumFractionDigits:0}).format(Number(value||0));
const num = value => Number(value||0).toLocaleString('pt-BR');
const profileNum = value => {
  const x=Number(value||0), nearest=Math.round(x);
  return (Number.isFinite(x)?(Math.abs(x-nearest)<1e-9?nearest:Math.trunc(x)):0).toLocaleString('pt-BR');
};
const profilePct = value => Number(value)>0&&Number(value)<1-1e-9?'menos de 1%':profileNum(value)+'%';
const statInt = value => num(Math.round(Number(value||0)));
const pct = value => Math.max(0,Math.min(100,Number(value||0)));
const rarityClass = r => 'rarity-' + String(r||'common').toLowerCase();
const titleCase = s => String(s||'').replace(/_/g,' ').replace(/\b\w/g,m=>m.toUpperCase());
function raidStatusLabel(value){
  const key=String(value||'').toLowerCase();
  return ({lobby:'Sala aberta',active:'Em andamento',completed:'Concluída',failed:'Fracassada',cancelled:'Cancelada',inactive:'Inativa'}[key]||titleCase(key));
}
function bossModeLabel(value){
  const key=String(value||'').toLowerCase();
  return ({common:'Comum',weekly:'Semanal',event:'Evento',event_completed:'Evento concluído',completed:'Concluído'}[key]||titleCase(key));
}
function loanStatusLabel(value){
  const key=String(value||'').toLowerCase();
  return ({pending:'Pendente',active:'Ativo',paid:'Pago',rejected:'Recusado',cancelled:'Cancelado',expired:'Expirado',overdue:'Atrasado'}[key]||titleCase(key));
}

function toast(message){
  const el=$('#toast');
  el.textContent=message;
  el.classList.add('show');
  clearTimeout(window.__alphaToast);
  window.__alphaToast=setTimeout(()=>el.classList.remove('show'),2600);
}

async function api(path, options){
  options=options||{};
  const headers=Object.assign({'content-type':'application/json','x-alpha-web-version':WEB_BUILD_ID},options.headers||{});
  if(ui.token) headers.authorization='Bearer '+ui.token;
  const res=await fetch(API_BASE+path,Object.assign({},options,{headers}));
  let body={};
  try{ body=await res.json(); }catch{}
  if(!res.ok || body.ok===false) throw new Error(body.error||('HTTP '+res.status));
  return body;
}

async function syncAvatar(force=false){
  if(!ui.token) return;
  if(!force && ui.avatarFetchedAt && Date.now()-ui.avatarFetchedAt<60000) return;
  ui.avatarFetchedAt=Date.now();
  try{
    const res=await fetch(API_BASE+'/api/v1/me/avatar',{headers:{authorization:'Bearer '+ui.token},cache:'no-store'});
    if(res.status===404){
      if(ui.avatarUrl) URL.revokeObjectURL(ui.avatarUrl);
      ui.avatarUrl='';
      return;
    }
    if(!res.ok) return;
    const blob=await res.blob();
    const next=URL.createObjectURL(blob);
    if(ui.avatarUrl) URL.revokeObjectURL(ui.avatarUrl);
    ui.avatarUrl=next;
  }catch{}
}

let pendingWebCode='';

function showPasswordLogin(){
  pendingWebCode='';
  $('#passwordLoginForm').classList.remove('hidden');
  $('#showCodeFormBtn').classList.remove('hidden');
  $('#codePanel').classList.add('hidden');
  $('#linkForm').classList.remove('hidden');
  $('#registerForm').classList.add('hidden');
  $('#recoverForm').classList.add('hidden');
  $('#verifiedPhoneHint').classList.add('hidden');
  $('#linkError').textContent='';
}

function showCodePanel(){
  $('#passwordLoginForm').classList.add('hidden');
  $('#showCodeFormBtn').classList.add('hidden');
  $('#codePanel').classList.remove('hidden');
  $('#linkForm').classList.remove('hidden');
  $('#registerForm').classList.add('hidden');
  $('#recoverForm').classList.add('hidden');
  $('#linkError').textContent='';
}

async function openWebCode(code){
  const clean=String(code||'').trim().toUpperCase().replace(/[^A-Z0-9]/g,'');
  if(!clean) throw new Error('Informe o código gerado pelo !web.');
  const state=await api('/api/v1/auth/code/status',{method:'POST',body:JSON.stringify({code:clean})});
  pendingWebCode=clean;
  $('#linkCode').value=clean;
  $('#linkForm').classList.add('hidden');
  $('#registerForm').classList.toggle('hidden',state.mode!=='register');
  $('#recoverForm').classList.toggle('hidden',state.mode!=='recover');
  $('#verifiedPhoneHint').textContent='📱 Telefone confirmado: final '+String(state.phoneHint||'indisponível');
  $('#verifiedPhoneHint').classList.remove('hidden');
  if(state.mode!=='register'&&state.mode!=='recover')throw new Error('Estado do código inválido.');
  $('#linkError').textContent='';
}

async function finishWebLogin(session){
  if(!session?.token)throw new Error('O servidor não confirmou a sessão.');
  natalPending.clear();natalBusy=false;ui.eventCenterLoading=false;ui.eventCenterFetchedAt=0;ui.eventTab='active';ui.natalTab='shop';ui.bingoV2=null;ui.bingoV2Loading=false;ui.bingoV2Busy=false;
  ui.forgeOptions=null;ui.forgeLoading=false;ui.forgeBusy=false;ui.forgeError='';ui.inventorySection='equipment';ui.stoneSaleDraft={};ui.stoneSaleBusy=false;ui.enchantQuote=null;ui.enchantLoading=false;ui.enchantBusy=false;ui.enchantError='';
  ui.token=session.token;
  localStorage.setItem(TOKEN_KEY,ui.token);
  pendingWebCode='';
  $('#loginPassword').value='';
  $('#registerPassword').value='';
  $('#registerConfirm').value='';
  $('#recoverPassword').value='';
  $('#recoverConfirm').value='';
  history.replaceState({},document.title,'/rpg');
  ui.data=null;ui.catalog=null;ui.extras=null;ui.racing=null;ui.eventCenter=null;
  await sync(false,true);
}

async function sync(silent,force=false){
  if(!ui.token || ui.syncing) return;
  if(!force && ui.data && Date.now()-ui.lastFullSyncAt<45000) return;
  ui.syncing=true;
  const syncToken=ui.token;
  setSync(false);
  try{
    const jobs=[];
    if(!ui.catalog) jobs.push(api('/api/v1/catalog'));
    else jobs.push(Promise.resolve(null));
    jobs.push(api('/api/v1/me/bootstrap'));
    const values=await Promise.all(jobs);
    if(ui.token!==syncToken)return; // Rejeita resposta de outra identidade em trânsito.
    if(values[0]) ui.catalog=values[0].data;
    const previousIncoming=new Set(incomingRelationshipProposals(ui.data).map(p=>String(p.from_jid||'')));
    const nextData=values[1].data;
    const freshProposal=incomingRelationshipProposals(nextData).find(p=>!previousIncoming.has(String(p.from_jid||'')));
    ui.data=nextData;
    ui.lastFullSyncAt=Date.now();
    ui.bossLiveVersion='';
    await syncAvatar(false);
    if(ui.token!==syncToken)return;
    showApp();
    render();
    setSync(true);
    if(freshProposal) toast('💍 '+String(freshProposal.from_name||'Alguém')+' te pediu em casamento.');
    else if(!silent) toast('Dados sincronizados com o Alpha Bot.');
  }catch(err){
    if(ui.token!==syncToken)return;
    if(/sessão web inválida|expirada/i.test(err.message)){
      logout(false);
      showLogin(err.message);
    }else{
      setSync(false);
      if(!silent) toast(err.message);
    }
  }finally{ ui.syncing=false; }
}

// Lightweight HP/status delta: never downloads full inventories or wallets.
async function syncBossLive(){
  if(!ui.token || !ui.data?.group || document.hidden || ui.syncing || ui.bossPolling) return;
  if(!['boss','raids'].includes(ui.page)) return;
  ui.bossPolling=true;
  try{
    const response=await api('/api/v1/me/boss-live?v='+encodeURIComponent(ui.bossLiveVersion));
    const live=response.data||{};
    if(!live.changed) return;
    ui.bossLiveVersion=String(live.version||'');
    const group=ui.data.group;
    for(const [key,next] of [['boss',live.boss],['bossEvent',live.bossEvent]]){
      const existing=group[key];
      if(Boolean(existing)!==Boolean(next)){
        await sync(true,true);
        return;
      }
      if(!existing || !next) continue;
      if(ui.data?.rebootV2&&(String(existing.mode||'')!==String(next.mode||'')||String(existing.weekendKey||'')!==String(next.weekendKey||''))){await sync(true,true);return;}
      if(key==='bossEvent'&&String(existing.eventId||'')!==String(next.eventId||'')){await sync(true,true);return;}
      existing.hp=Number(next.hp||0);
      if(next.phase!==undefined)existing.phase=next.phase;
      if(next.atk!==undefined)existing.atk=next.atk;
      existing.maxHp=Number(next.maxHp||0);
      existing.status=String(next.status||existing.status||'');
      existing.updatedAt=Number(next.updatedAt||0);
    }
    render();
  }catch{
    // The next scheduled or manual full refresh remains available.
  }finally{ui.bossPolling=false;}
}

async function loadBingoV2(){
  if(!ui.token||ui.bingoV2Loading)return;
  const token=ui.token;
  ui.bingoV2Loading=true;
  try{
    const response=await api('/api/v1/me/bingo-v2');
    if(ui.token!==token)return;
    ui.bingoV2=response.data||null;
  }catch(err){
    if(ui.token===token)ui.bingoV2=null;
  }finally{
    if(ui.token===token){ui.bingoV2Loading=false;if(ui.page==='events'&&ui.data&&ui.catalog)render();}
  }
}
async function buyBingoV2Web(){
  if(ui.bingoV2Busy||!ui.token)return;
  const token=ui.token,b=ui.bingoV2;
  if(!b?.enabled||!b.available||b.phase!=='registration'||!b.startAt||Date.now()>=b.startAt)
    return toast('Não existem inscrições abertas no Bingo V2.');
  ui.bingoV2Busy=true;
  try{
    const response=await api('/api/v1/action/bingoV2.buy',{method:'POST',body:'{}'});
    if(ui.token!==token)return;
    toast(response.result?.alreadyOwned?'Sua cartela já estava registrada.':'Cartela V2 comprada por '+money(response.result?.price??b.price)+'.');
    await Promise.all([loadBingoV2(),sync(true,true)]);
  }catch(err){if(ui.token===token)toast(String(err.message||'Falha ao adquirir a cartela.'));}
  finally{if(ui.token===token){ui.bingoV2Busy=false;if(ui.page==='events')render();}}
}
async function loadAuction(){
  if(!ui.token || ui.auctionLoading) return;
  ui.auctionLoading=true;
  try{
    const response=await api('/api/v1/me/auction');
    ui.auction=response.data;
    ui.auctionClockOffset=Number(response.data.serverTime||Date.now())-Date.now();
    ui.auctionError='';
  }catch(err){
    ui.auctionError=String(err.message||'Leilão indisponível');
    ui.auction=null;
  }finally{
    ui.auctionLoading=false;
    if(ui.page==='auction' && ui.data && ui.catalog) render();
  }
}

async function auctionBid(amount){
  if(ui.auctionSubmitting) return;
  ui.auctionSubmitting=true;
  try{
    if(!ui.auction?.acceptingBids) throw new Error('Este lote já não aceita lances.');
    const v2=Boolean(ui.auction?.enabled);
    const offered=v2&&/^\+\d+$/.test(String(amount))?
      Number(ui.auction?.nextMinimum||0):v2?Number(amount):amount;
    const response=await api(v2?'/api/v1/action/auctionV2.bid':'/api/v1/action/auction.bid',{
      method:'POST',body:JSON.stringify({amount:offered})
    });
    ui.auctionAmount='';
    await loadAuction();
    await sync(true,true); // refresh the real wallet only after a confirmed auction transaction
    toast(response.result?.accepted?'🔨 Lance registrado no leilão!':'Lance não confirmado.');
  }catch(err){
    toast(String(err.message||'Não foi possível registrar o lance.'));
    await loadAuction();
  }finally{
    ui.auctionSubmitting=false;
    if(ui.page==='auction') render();
  }
}

async function syncExtras(force){
  if(!ui.token) return null;
  if(!force && ui.extras && Date.now()-ui.extrasFetchedAt<30000) return ui.extras;
  try{
    const response=await api('/api/v1/me/extras');
    ui.extras=response.data;
    ui.extrasFetchedAt=Date.now();
    return ui.extras;
  }catch(err){
    toast(err.message);
    throw err;
  }
}

async function loadEventCenter(force=false){
  if(!ui.token || ui.eventCenterLoading)return ui.eventCenter;
  if(!force && ui.eventCenter && Date.now()-ui.eventCenterFetchedAt<30000)return ui.eventCenter;
  const token=ui.token,revision=natalStatusRevision;
  ui.eventCenterLoading=true;
  try{
    const response=await api('/api/v1/me/event-center');
    if(ui.token!==token)return null;
    const incoming=response.data||null;
    // Uma leitura anterior à compra não pode sobrescrever o saldo pós-commit.
    if(incoming&&revision!==natalStatusRevision)incoming.natal=ui.eventCenter?.natal||null;
    ui.eventCenter=incoming;
    ui.eventCenterFetchedAt=Date.now();
    ui.eventCenterError='';
  }catch(err){
    if(ui.token===token)ui.eventCenterError=String(err?.message||'Não foi possível carregar os eventos.');
  }finally{if(ui.token===token)ui.eventCenterLoading=false;}
  return ui.eventCenter;
}
async function openWebPage(page){
  // Rotas legadas não podem reabrir NPCs removidos da navegação.
  if(page==='npcs')page='shop';
  ui.page=page;
  setMenu(false);
  const jobs=[];
  if(page==='contracts')jobs.push(loadContracts());
  if(page==='inventory'){jobs.push(loadRelics());if(ui.inventorySection==='forge')jobs.push(loadForgeOptions());}
  if(['social','market','clan','games','activities','progression','rankings','loans','contracts','events'].includes(page))
    jobs.push(syncExtras(false).catch(()=>null));
  if(page==='events'){jobs.push(loadEventCenter(false));jobs.push(loadBingoV2());}
  if(page==='duels'&&ui.data?.rebootV2)jobs.push(loadAlphaArena());
  if(page==='auction')jobs.push(loadAuction());
  if(page==='racing')jobs.push(loadRacing(false));
  if(page==='clan'){jobs.push(loadSiege(true));jobs.push(checkWebBuild());}
  await Promise.all(jobs);
  render();
  window.scrollTo({top:0,left:0,behavior:'auto'});
}
function actionFeedback(name,result){
  if(name==='arena.battle'&&result?.arenaLimit)return 'As '+num(result.limit||6)+' tentativas de hoje acabaram.';
  if(name==='arena.battle'&&result?.ok)return result.won?'🏆 Vitória na Arena Alpha!':'⚔️ Derrota na Arena Alpha.';
  if(name==='battle'&&result?.staleHp)return 'O HP mudou desde a última atualização. Confira os valores e escolha Duelar com HP atual.';
  if(name==='stone.upgrade'&&result)return (result.outcome==='success'?'✅ Encantamento aprimorado para Lv.'+result.next:result.outcome==='breakage'?'💥 Pedra quebrada. Equipamento intacto.':'⚠️ Falha. Pedra preservada.')+' • '+money(result.cost);
  if((name==='game.quiz.answer'||name==='game.number.guess')&&result?.rewardCooldown) return '✅ Acertou! Prêmio em recarga (30 min entre Quiz e Número).';
  if(result&&result.ok===false&&Number(result.remaining)>0) return '⏳ Recarga: '+formatRemaining(result.remaining);
  if(result&&result.cooldown&&Number(result.remainingMs)>0) return '⏳ Aguarde '+formatRemaining(Number(result.remainingMs)/1000);
  if(name==='daily'&&result&&result.ok) return '🎁 Bônus diário recebido • '+money(result.totalCash||result.amount||0)+' • sequência '+num(result.streak||1);
  if(name==='work'&&result&&result.ok) return '💼 Trabalho concluído • +'+money(result.amount||0)+' • recarga de 30 min';
  if(name==='pet.energy'&&result) return '⚡ '+String(result.petName||'Pet')+' recuperou '+num(result.recovered||0)+' energia • '+num(result.energy||0)+'/'+num(result.max||0)+' • Energéticos restantes: '+num(result.remaining||0);
  if(name==='all'&&result) return '⚡ Rotina completa processada. Veja o resultado abaixo.';
  return 'Ação concluída no Alpha Bot.';
}
async function loadRacing(force=false){
  if(!ui.token)return null;
  if(ui.racingLoading)return ui.racing;
  if(!force&&ui.racing&&Date.now()-ui.racingFetchedAt<30000)return ui.racing;
  ui.racingLoading=true;
  if(ui.page==='racing')render();
  try{
    const response=await api('/api/v1/me/racing');
    ui.racing=response.data;
    ui.racingFetchedAt=Date.now();
    return ui.racing;
  }catch(err){
    toast('Garagem Alpha: '+err.message);
    return null;
  }finally{
    ui.racingLoading=false;
    if(ui.page==='racing')render();
  }
}
async function racingAction(action,body,op){
  if(ui.racingBusy)return;
  ui.racingBusy=true;
  try{
    const feedback={buy:'🚘 Carro adquirido!',equip:'✅ Carro equipado!',upgrade:'🔧 Instalação iniciada!',repair:'🧰 Carro reparado!',solo:'🏁 Corrida realizada!',challenge:'⚔️ Desafio enviado!',accept:'🏆 Desafio concluído!',cancel:'🛑 Desafio cancelado!'};
    const result=await doAction(action,body,{success:feedback[op]||'Ação concluída'});
    if(op==='solo')ui.racingLast={type:'solo',value:result};
    if(op==='accept')ui.racingLast={type:'pvp',value:result};
    await loadRacing(true);
  }catch(_error){
    // Erros são exibidos em doAction; não repetir pagamentos ou corridas.
  }finally{
    ui.racingBusy=false;
  }
}

async function loadSiege(force=false){
  if(!ui.token||ui.siegeLoading)return ui.siege;
  if(!force&&ui.siegeFetchedAt&&Date.now()-ui.siegeFetchedAt<10000)return ui.siege;
  ui.siegeLoading=true;
  try{
    const previous=ui.siege?.match;
    const result=await api('/api/v1/me/clan-siege');
    const next=result.data||{enabled:false};
    if(next.requiredWebVersion&&next.requiredWebVersion!==WEB_BUILD_ID)
      throw Error('Atualização obrigatória do Alpha Web V5. Recarregue a página antes do Cerco.');
    const current=next.match;
    if(current?.status==='active'&&(
      previous?.status!=='active'||previous?.id!==current.id||previous?.round!==current.round
    )){ui.siegePreviewAction=null;ui.siegePreviewTarget=null;} // nova rodada: exigir nova escolha e alvo
    ui.siege=next;
    ui.siegeError='';
  }catch(err){
    ui.siege={enabled:false};
    ui.siegeError=/HTTP 404/i.test(err.message)?'API de guerra ainda não disponível.':String(err.message||err);
  }finally{
    ui.siegeLoading=false;
    ui.siegeFetchedAt=Date.now();
  }
  if(ui.page==='clan')render();
  return ui.siege;
}
async function submitSiege(command,body){
  if(ui.siegeBusy)return;
  if(command==='move'&&ui.siege?.requiredWebVersion&&ui.siege.requiredWebVersion!==WEB_BUILD_ID){
    toast('Versão do Cerco desatualizada: recarregue a página.');return;
  }
  ui.siegeBusy=true;
  try{
    const result=await api('/api/v1/me/clan-siege/'+command,{method:'POST',body:JSON.stringify(body||{})});
    if(result.ok===false)throw Error(result.reason||'Não foi possível executar.');
    toast(command==='move'?'Ação secreta registrada.':command==='fortress-upgrade'?'🏰 Obra da fortaleza iniciada com dinheiro do tesouro!':'Guerra atualizada.');
    ui.siegePreviewAction=null;ui.siegePreviewTarget=null;
    await loadSiege(true);
  }catch(err){ui.siegeError=String(err.message||err);toast(ui.siegeError);render();}
  finally{ui.siegeBusy=false;}
}

async function doAction(name,body,options){
  options=options||{};
  try{
    if(!options.quiet) toast('Processando...');
    const response=await api('/api/v1/action/'+encodeURIComponent(name),{method:'POST',body:JSON.stringify(body||{})});
    ui.lastResult=response.result;
    if(options.afterSync!==false) await sync(true,true);
    if(name==='clan.donate'&&ui.page==='clan')await loadSiege(true).catch(()=>null);
    if(['social','market','clan','games','activities','progression','rankings','loans','contracts'].includes(ui.page)){
      await syncExtras(true).catch(()=>null);
      render();
    }
    if(!options.quiet) toast(options.success||actionFeedback(name,response.result));
    return response.result;
  }catch(err){
    if(!options.quiet) toast(err.message);
    throw err;
  }
}

function setSync(ok){
  const el=$('#syncBadge');
  if(!el) return;
  el.textContent=ok?'● DADOS DO RPG SINCRONIZADOS':'● SINCRONIZANDO';
  el.classList.toggle('ok',!!ok);
}

function showApp(){
  $('#loginOverlay').classList.add('hidden');
  $('#app').classList.remove('hidden');
}
function showLogin(error){
  $('#app').classList.add('hidden');
  $('#loginOverlay').classList.remove('hidden');
  $('#linkError').textContent=error||'';
  const previous=$('#resumeSessionBtn');
  if(previous)previous.hidden=!localStorage.getItem(TOKEN_KEY);
}
async function logout(remote){
  stopRaidAuto();
  stopBossAuto();
  if(remote!==false && ui.token){
    try{ await api('/api/v1/auth/logout',{method:'POST',body:'{}'}); }catch{}
  }
  if(ui.avatarUrl) URL.revokeObjectURL(ui.avatarUrl);
  ui.avatarUrl=''; ui.avatarFetchedAt=0;
  natalPending.clear();natalBusy=false;ui.eventCenter=null;ui.eventCenterLoading=false;ui.eventCenterFetchedAt=0;ui.bingoV2=null;ui.bingoV2Loading=false;ui.bingoV2Busy=false;ui.eventTab='active';ui.natalTab='shop';
  ui.forgeOptions=null;ui.forgeLoading=false;ui.forgeBusy=false;ui.forgeError='';ui.inventorySection='equipment';ui.stoneSaleDraft={};ui.stoneSaleBusy=false;ui.enchantQuote=null;ui.enchantLoading=false;ui.enchantBusy=false;ui.enchantError='';
  ui.alphaArena=null;ui.alphaArenaError='';ui.alphaArenaBusy=false;
  ui.token=''; ui.data=null; ui.catalog=null; ui.extras=null; ui.extrasFetchedAt=0; ui.collarTab='main';ui.collarPage=0;ui.collarBought=null;
  ui.racing=null;ui.racingFetchedAt=0;ui.racingLast=null;
  ui.siege=null;ui.siegeFetchedAt=0;ui.siegeError='';
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(SWITCH_PENDING_KEY);
  showLogin();
}

function setMenu(open){
  const side=$('#sidebar');
  const back=$('#menuBackdrop');
  const isOpen=Boolean(open);
  if(side) side.classList.toggle('open',isOpen);
  if(back){
    back.classList.toggle('open',isOpen);
    back.setAttribute('aria-hidden',isOpen?'false':'true');
  }
  document.body.classList.toggle('menu-open',isOpen);
}

function renderNav(){
  $('#nav').innerHTML=navItems.map(item=>{
    return '<button class="nav-btn '+(ui.page===item[0]?'active':'')+'" data-page="'+item[0]+'"><span>'+item[1]+'</span>'+item[2]+'</button>';
  }).join('');
  document.querySelectorAll('[data-page]').forEach(btn=>btn.onclick=()=>openWebPage(btn.dataset.page));
}

function profile(){
  return (ui.data&&ui.data.combatProfile) || (ui.data&&ui.data.profile) || {};
}
function currentGroup(){
  return ui.data&&ui.data.group;
}
function collection(){
  return ((ui.data&&ui.data.pets)||[]).filter(p=>!COLLAB_HERO_ART[p.species]);
}
function catalogPets(){
  return ((ui.catalog&&ui.catalog.pets)||[]).filter(p=>!COLLAB_HERO_ART[p.species]);
}
function itemCount(id){
  const row=((ui.data&&ui.data.inventory)||[]).find(x=>x.item_id===id);
  return Number(row&&row.quantity||0);
}

function renderHeader(){
  const p=profile();
  const raw=(ui.data&&ui.data.profile)||p;
  $('#miniProfile').innerHTML='<div class="mini-profile-row">'+(ui.avatarUrl?'<img class="mini-avatar" src="'+esc(ui.avatarUrl)+'" alt="">':'<div class="mini-avatar fallback">A</div>')+'<div><strong>'+esc(raw.push_name||'Jogador')+'</strong><small>Nível '+num(raw.level)+' • '+(ui.data&&ui.data.identity&&ui.data.identity.groupLinked?'grupo vinculado':'sem grupo vinculado')+'</small></div></div>';
  $('#topStats').innerHTML=[
    '<span class="top-pill">❤️ '+num(p.effective_hp||p.hp)+'/'+num(p.effective_max_hp||p.max_hp)+'</span>',
    '<span class="top-pill">💵 '+money(raw.cash)+'</span>',
    '<span class="top-pill">🏦 '+money(raw.bank)+'</span>'
  ].join('');
  const title=(navItems.find(x=>x[0]===ui.page)||['','','Alpha RPG'])[2];
  $('#pageTitle').textContent=title;
}

function cooldownKey(key){
  return String(key||'').split(':')[0].trim().toLowerCase();
}
function cooldownLabel(key){
  const action=cooldownKey(key);
  const map={battle:'Duelo',rob:'Roubar',work:'Trabalhar',uber:'Uber',ifood:'iFood',daily:'Bônus diário',petduel:'Duelo Pet',dungeon:'Masmorra'};
  return map[action]||titleCase(action||'Recarga');
}
function formatRemaining(seconds){
  const total=Math.max(0,Math.ceil(Number(seconds||0)));
  const h=Math.floor(total/3600),m=Math.floor((total%3600)/60),s=total%60;
  if(h>0) return h+'h '+m+'m';
  if(m>0) return m+'m '+s+'s';
  return s+'s';
}
function cooldownExpiry(action){
  const row=((ui.data&&ui.data.cooldowns)||[]).find(x=>cooldownKey(x.key)===String(action||'').toLowerCase());
  return row?Number(row.expires_at||0):0;
}
function cooldownRemaining(action){
  const nowSec=Math.floor(Date.now()/1000);
  const expires=cooldownExpiry(action);
  return expires?Math.max(0,expires-nowSec):0;
}
function refreshLiveCountdowns(){
  document.querySelectorAll('[data-auction-ends]').forEach(el=>{
    const left=Math.max(0,Math.ceil((Number(el.dataset.auctionEnds||0)-Date.now()-ui.auctionClockOffset)/1000));
    el.textContent=left>0?formatRemaining(left):'Encerrando...';
    if(left<=0)document.querySelectorAll('[data-auction-increment],[data-auction-form] button').forEach(btn=>{btn.disabled=true;});
  });
  const nowSec=Math.floor(Date.now()/1000);
  document.querySelectorAll('[data-cooldown-expires]').forEach(el=>{
    const expires=Number(el.dataset.cooldownExpires||0);
    const remain=Math.max(0,expires-nowSec);
    el.textContent=formatRemaining(remain);
    if(remain<=0){
      const row=el.closest('.list-row');
      if(row) row.remove();
    }
  });
  document.querySelectorAll('[data-work-cooldown]').forEach(btn=>{
    const expires=Number(btn.dataset.workCooldown||0);
    const remain=Math.max(0,expires-nowSec);
    if(remain>0){
      btn.disabled=true;
      btn.textContent='⏳ Trabalhar • '+formatRemaining(remain);
    }else{
      btn.disabled=false;
      btn.textContent='💼 Trabalhar';
      delete btn.dataset.workCooldown;
    }
  });
}
function transactionLabel(type){
  const map={
    work:'Trabalho',income_tax:'TAXADE',uber:'Uber',ifood:'iFood',transfer:'PIX',
    shop:'Loja',market:'Mercado',market_sale:'Venda no mercado',raid_reward:'Raid',
    boss_reward:'Boss',business_collect:'Negócios',daily:'Bônus diário',loan:'Empréstimo',
    equipment_upgrade:'Melhoria de equipamento',pet_rename:'Renomear pet',raid_key_auto:'Chave Raid'
  };
  return map[String(type||'')]||titleCase(String(type||'movimentação').replace(/_/g,' '));
}
function renderTransactions(limit){
  const rows=((ui.data&&ui.data.recentTransactions)||[]).slice(0,Number(limit||20));
  if(!rows.length) return '<div class="empty">Nenhuma movimentação recente.</div>';
  return '<div class="list transactions">'+rows.map(t=>{
    const outgoing=t.direction==='out',incoming=t.direction==='in';
    const sign=outgoing?'-':incoming?'+':'';
    const when=Number(t.created_at||0)>0?new Date(Number(t.created_at)*1000).toLocaleString('pt-BR'):'';
    const who=t.counterparty?' • '+esc(t.counterparty):'';
    return '<div class="list-row"><div><strong>'+esc(transactionLabel(t.type))+'</strong><small>'+esc(t.note||'')+who+(when?' • '+esc(when):'')+'</small></div><strong class="'+(incoming?'money-in':outgoing?'money-out':'')+'">'+sign+money(t.amount)+'</strong></div>';
  }).join('')+'</div>';
}

function renderCooldowns(){
  const rows=(ui.data&&ui.data.cooldowns)||[];
  const nowSec=Math.floor(Date.now()/1000);
  const known=new Set(['battle','rob','work','uber','ifood','daily','petduel','dungeon']);
  const active=rows.filter(row=>Number(row.expires_at||0)>nowSec && known.has(cooldownKey(row.key)));
  if(!active.length) return '<div class="empty">Nenhuma recarga ativa.</div>';
  return '<div class="list">'+active.map(row=>{
    const expires=Number(row.expires_at||0);
    const remain=Math.max(0,expires-nowSec);
    return '<div class="list-row"><span>'+esc(cooldownLabel(row.key))+'</span><strong data-cooldown-expires="'+expires+'">'+esc(formatRemaining(remain))+'</strong></div>';
  }).join('')+'</div>';
}

function statCard(label,value,sub){
  return '<div class="card stat-card"><small>'+esc(label)+'</small><strong>'+esc(value)+'</strong><span>'+esc(sub||'')+'</span></div>';
}

function renderLiveGroupState(group){
  if(!group) return '<div class="empty">Vincule pelo !web dentro do grupo para acompanhar Boss, Raids e eventos daqui.</div>';
  const boss=group.bossEvent||group.boss||null;
  const raids=(group.raids||[]).filter(r=>r&&['lobby','active'].includes(r.status));
  const games=group.games||{};
  const activeGames=Object.keys(games).filter(k=>games[k] && !['boss','boss_event'].includes(k));
  let html='<div class="list">';
  if(boss){
    const hp=Number(boss.hp||0),max=Math.max(1,Number(boss.maxHp||1));
    html+='<div class="list-row"><div><strong>👹 '+esc(boss.name||'Boss')+'</strong><small>'+num(hp)+'/'+num(max)+' HP</small></div><button class="btn" data-go-page="boss">Abrir</button></div>';
  }else html+='<div class="list-row"><span>👹 Boss</span><small>Nenhum ativo</small></div>';
  if(raids.length){
    for(const raid of raids.slice(0,4)){
      html+='<div class="list-row"><div><strong>⚔️ Raid Lv.'+num(raid.level)+'</strong><small>'+esc(raidStatusLabel(raid.status))+' • '+num(Object.keys(raid.players||{}).length)+'/5</small></div><button class="btn" data-go-page="raids">Abrir</button></div>';
    }
  }else html+='<div class="list-row"><span>⚔️ Raids</span><small>Nenhuma aberta</small></div>';
  html+='<div class="list-row"><span>🎮 Sessões de minigame</span><strong>'+num(activeGames.length)+'</strong></div>';
  return html+'</div>';
}

function renderDoubleRewardEvent(){
  const event=(ui.data&&ui.data.events&&ui.data.events.doubleReward)||null;
  if(!event || (!event.active&&!event.scheduled)) return '';
  const now=Date.now();
  const ms=event.active?Math.max(0,Number(event.endsAt||0)-now):Math.max(0,Number(event.startsAt||0)-now);
  const mins=Math.max(1,Math.ceil(ms/60000));
  return '<div class="section card double-event '+(event.active?'active':'scheduled')+'">'+
    '<div class="section-title"><div><h3>🔥 Evento de recompensa '+(event.active?'ATIVO':'AGENDADO')+'</h3><small>Dinheiro ×'+num(event.moneyMultiplier||1)+' • XP ×'+num(event.xpMultiplier||1)+'</small></div><span class="tag '+(event.active?'good':'')+'">⏳ '+mins+' min</span></div>'+
    '<p>'+(event.active?'Trabalho, Uber, iFood, Masmorra e outras recompensas elegíveis já usam esses multiplicadores no servidor.':'O multiplicador ainda não começou.')+'</p>'+
  '</div>';
}

function renderLuckyBoxEvent(){
  const event=(ui.data&&ui.data.events&&ui.data.events.luckyBox)||null;
  if(!event || (!event.active&&!event.scheduled)) return '';
  const qty=itemCount('caixa_sorte');
  const now=Date.now();
  const ms=event.active?Math.max(0,Number(event.endsAt||0)-now):Math.max(0,Number(event.startsAt||0)-now);
  const mins=Math.max(1,Math.ceil(ms/60000));
  return '<div class="section card lucky-event '+(event.active?'active':'scheduled')+'">'+
    '<div class="section-title"><div><h3>🎁 Evento Caixa da Sorte '+(event.active?'ATIVO':'AGENDADO')+'</h3><small>Multiplicador de sorte ×'+num(event.multiplier||2)+'</small></div><span class="tag '+(event.active?'good':'')+'">⏳ '+mins+' min</span></div>'+
    '<p>'+(event.active?'As Caixas da Sorte abertas agora usam o multiplicador do evento compartilhado do WhatsApp.':'O bônus ainda não começou.')+'</p>'+
    (event.active&&qty>0?'<div class="hero-actions"><button class="btn primary" data-lucky-open="1">Abrir 1</button><button class="btn good" data-lucky-open="'+Math.min(50,qty)+'">Abrir '+Math.min(50,qty)+'</button><span class="tag">'+qty+' caixa(s)</span></div>':'')+
  '</div>';
}

function renderHome(){
  const p=profile(), raw=ui.data.profile||p;
  const hpMax=Number(p.effective_max_hp||p.max_hp||1), hp=Number(p.effective_hp||p.hp||0);
  const group=currentGroup();
  const activities=(ui.data&&ui.data.activities)||{};
  const missions=(ui.data&&ui.data.dailyMissions)||[];
  const dailyDone=Boolean(ui.data&&ui.data.streak&&ui.data.streak.claimedToday);
  const dailyStreak=Number(ui.data&&ui.data.streak&&ui.data.streak.streak||0);
  const workExpires=cooldownExpiry('work');
  const workRemain=cooldownRemaining('work');
  const dailyText=dailyDone?'✅ Bônus diário feito':'🎁 Bônus diário';
  const workText=workRemain>0?'⏳ Trabalhar • '+formatRemaining(workRemain):'💼 Trabalhar';
  return renderDoubleRewardEvent()+renderLuckyBoxEvent()+
    '<div class="event-home-link"><div><strong>🎉 Central de Eventos</strong><small>Eventos ativos, próximas caçadas e rankings do RPG</small></div><button class="btn primary" data-go-page="events">Ver eventos →</button></div>'+ 
    '<div class="event-home-link racing-home-link"><div><strong>🏎️ Garagem Alpha</strong><small>Quatro carros, oficina, corridas e ranking</small></div><button class="btn primary" data-go-page="racing">Abrir garagem →</button></div>'+
    '<div class="hero card">'+
    '<div><p class="eyebrow">CONTA REAL DO WHATSAPP</p><h2>'+esc(raw.push_name||'Jogador')+'</h2>'+
    '<p class="muted">Dados carregados diretamente do mesmo Neon usado pelo Alpha Bot.</p>'+
    '<div class="home-hp"><div><span>❤️ HP</span><strong>'+profileNum(hp)+'/'+profileNum(hpMax)+'</strong></div><div class="progress"><span style="width:'+pct(hp/hpMax*100)+'%"></span></div></div>'+
    '<div class="home-exp"><div><span>⭐ EXP</span><strong>'+num(raw.exp||0)+'/'+num(Math.max(1,Number(raw.exp_required??(Number(raw.level||1)*100))))+'</strong></div><div class="progress exp-progress"><span style="width:'+pct(Number(raw.exp||0)/Math.max(1,Number(raw.exp_required??(Number(raw.level||1)*100)))*100)+'%"></span></div></div>'+
    (raw.daily_xp?'<div class="home-exp"><div><span>📊 XP hoje • sem teto</span><strong>'+num(raw.daily_xp.used)+' XP</strong></div><small>Ganho atual: '+Math.round(Number(raw.daily_xp.rate)*100)+'% • 00h–05h59: 70% • 06h–23h59: 100% • RaidLote: 60% sem redução adicional. O contador informativo reinicia à meia-noite (Brasília).</small></div>':'')+
    '<div class="hero-actions"><button class="btn heal" data-player-heal '+(hp>=hpMax?'disabled':'')+'>'+(hp>=hpMax?'❤️ HP cheio':'❤️ Curar')+'</button><button class="btn primary" data-action="daily" '+(dailyDone?'disabled':'')+'>'+dailyText+'</button><button class="btn good" data-action="all">⚡ Rotina completa</button><button class="btn" data-action="work" '+(workRemain>0?'disabled':'')+' '+(workExpires?'data-work-cooldown="'+workExpires+'"':'')+'>'+workText+'</button><button class="btn" data-resync>↻ Sincronizar</button></div>'+
    '<div class="home-action-status"><span>🎁 Bônus diário: <strong>'+(dailyDone?'feito hoje':'disponível')+'</strong> • sequência '+num(dailyStreak)+'</span><span>💼 Trabalho: <strong>'+(workRemain>0?'recarga '+esc(formatRemaining(workRemain)):'disponível')+'</strong></span></div></div>'+
    '<div class="hero-side"><div><small>CARTEIRA</small><strong>'+money(raw.cash)+'</strong></div><div><small>BANCO</small><strong>'+money(raw.bank)+'</strong></div><div><small>ARMA</small><strong>'+esc(p.weapon_name||'Nenhuma')+' Lv.'+num(p.weapon_level||1)+'</strong></div><div><small>ARMADURA</small><strong>'+esc(p.armor_name||'Nenhuma')+' Lv.'+num(p.armor_level||1)+'</strong></div></div>'+
  '</div>'+
  resultPanel()+
  '<div class="grid stats">'+
    statCard('NÍVEL',num(raw.level),'EXP '+num(raw.exp))+
    statCard('ATK',profileNum(p.effective_atk||p.atk),'Base '+profileNum(p.base_atk||p.atk))+
    statCard('DEF',profileNum(p.effective_def||p.def),'Base '+profileNum(p.base_def||p.def))+
    statCard(p.pvp_crit!=null?'CRÍTICO PvP':'CRÍTICO',profilePct(Number(p.pvp_crit??p.effective_crit??0)*100),'Sem bônus de pet • VEL '+profileNum(p.effective_spd||p.spd))+
  '</div>'+
  '<div class="section grid two">'+
    '<div class="card"><div class="section-title"><h3>Missões diárias</h3><small>'+ (Array.isArray(missions)?missions.length:(missions.missions||[]).length)+' missões</small></div>'+renderMissionList(missions)+'</div>'+
    '<div class="card"><div class="section-title"><h3>Estado compartilhado</h3><small>Neon</small></div>'+
      '<div class="list">'+
        '<div class="list-row"><span>Grupo</span><small>'+(group?'Vinculado':'Use !web no grupo')+'</small></div>'+
        '<div class="list-row"><span>Pets na coleção</span><strong>'+collection().length+'</strong></div>'+
        '<div class="list-row"><span>Itens diferentes</span><strong>'+((ui.data.inventory||[]).length)+'</strong></div>'+
        '<div class="list-row"><span>Dormindo</span><strong>'+(activities.sleep?'SIM':'NÃO')+'</strong></div>'+
        '<div class="list-row"><span>Carpinando</span><strong>'+(activities.carpinar?'SIM':'NÃO')+'</strong></div>'+
      '</div>'+
    '</div>'+
  '</div>'+
  '<div class="section grid two">'+
    '<div class="card"><div class="section-title"><h3>Ao vivo no grupo</h3><small>Mesmo estado do WhatsApp</small></div>'+renderLiveGroupState(group)+'</div>'+
    '<div class="card"><div class="section-title"><h3>Cooldowns ativos</h3><small>Servidor</small></div>'+renderCooldowns()+'</div>'+
  '</div>'+
  '<div class="section card"><div class="section-title"><h3>Últimas movimentações</h3><small>WhatsApp + Web</small></div>'+renderTransactions(8)+'</div>';
}

function renderMissionList(board){
  const missions=Array.isArray(board)?board:(board?.missions||[]);
  const bonus=board?.bonusAllSix?'<div class="list-row"><div><strong>Bônus do quadro completo</strong><small>R$ '+num(board.bonusCash)+' • '+num(board.bonusXp)+' EXP • '+num(board.bonusQty)+' Fragmentos Universais de Raid'+(board.bonusBoxQty?' • '+num(board.bonusBoxQty)+'x '+(board.bonusBoxId==='caixa_rara'?'Caixa Rara':'Caixa Épica'):'')+'</small></div><span class="tag '+(board.bonusClaimed?'good':'')+'">'+(board.bonusClaimed?'RESGATADO':'6 MISSÕES')+'</span></div>':'';
  if(!missions.length) return '<div class="empty">Nenhuma missão diária carregada.</div>';
  return '<div class="list">'+missions.map(m=>{
    const done=Number(m.progress||0)>=Number(m.target||1);
    return '<div class="list-row"><div><strong>'+esc(m.title)+'</strong><small>'+num(m.progress)+'/' +num(m.target)+' • R$ '+num(m.reward_cash)+' • '+num(m.reward_xp)+' EXP'+(m.reward_pet_xp?' • '+num(m.reward_pet_xp)+' EXP pet':'')+(m.mission_type==='legend_raid'?' • 1 Caixa Épica':'')+'</small></div><span class="tag '+(done?'good':'')+'">'+(m.claimed?'RESGATADA':done?'PRONTA':'ATIVA')+'</span></div>';
  }).join('')+bonus+'</div>';
}

function specialtyText(p){
  const s=p&&p.specialty;
  if(!s) return '';
  const stats=s.stats || (s.stat?{[s.stat]:s.base}:{});
  const labels={damage:'dano',bossDamage:'Boss',defense:'defesa',crit:'crítico',dodge:'esquiva',speed:'VEL',xp:'XP',drop:'itens raros'};
  const parts=Object.entries(stats).filter(x=>Number(x[1])>0).map(x=>{
    return '+'+x[1]+(x[0]==='speed'?' ':'% ')+(labels[x[0]]||x[0]);
  });
  if(Number(s.healPct||0)>0) parts.push('cura '+s.healPct+'% / '+s.healCooldown+' rodadas');
  return parts.join(' • ');
}

function petPortrait(species){
  return '<div class="pet-portrait">'+petVisualMarkup(species,'pet-official-art')+'</div>';
}
const collarRanks=['⚪ Comum','🟢 Incomum','🔵 Rara','🟣 Épica','🟠 Lendária','🔴 Mítica'];
const collarMaterials=[['coleira_egide_primordial','Égide Primordial',1],['nucleo_pedra','Fragmentos Raid 10',500],['olho_abissal','Fragmentos Raid 20',300],['essencia_rei_abissal','Fragmentos Raid 30',150],['fragmento_caos','Fragmentos Raid 60',50]];
function collarFree(id){const row=(ui.data?.inventory||[]).find(x=>x.item_id===id);return Math.max(0,Number(row?.quantity||0)-Number(row?.bound_quantity||0))}
function collarName(c){return c?c.name+' (-'+Number(c.percent)+'%)':'Sem coleira'}
function petCollarControls(p){
  const catalog=ui.data?.petCollars||[];
  if(!catalog.length||!p.id)return '';
  const equipped=catalog.find(c=>c.id===p.collar_id);
  const owned=catalog.filter(c=>collarFree(c.id)>0&&c.id!==p.collar_id);
  return '<div class="section"><p>🛡️ <strong>'+esc(collarName(equipped))+'</strong></p>'+
    (owned.length?'<select data-collar-select="'+Number(p.id)+'" aria-label="Coleira para o pet">'+owned.map(c=>'<option value="'+esc(c.id)+'" '+(ui.collarBought===c.id?'selected':'')+'>'+esc(collarName(c))+' • ×'+collarFree(c.id)+'</option>').join('')+'</select><button class="btn good" data-collar-equip="'+Number(p.id)+'">Equipar</button>':'<small>Nenhuma coleira livre para equipar.</small>')+
    (equipped?'<button class="btn" data-collar-remove="'+Number(p.id)+'">Remover coleira</button>':'')+'</div>';
}
function petCollarShop(){
  const catalog=ui.data?.petCollars||[];
  if(!catalog.length)return '';
  const pets=collection().filter(p=>p.id!=null),protectedCount=pets.filter(p=>catalog.some(c=>c.id===p.collar_id)).length;
  const tab=ui.collarTab||'main';
  const tabs=[['shop','🛒 Loja'],['inventory','🎒 Minhas coleiras'],['equip','🐾 Equipar'],['remove','🔓 Remover'],['forge','🔨 Forja mítica'],['info','📖 Informações']];
  const nav='<div class="pet-actions">'+tabs.map(([id,label])=>'<button class="btn '+(tab===id?'primary':'')+'" data-collar-tab="'+id+'">'+label+'</button>').join('')+'</div>';
  let content='';
  if(tab==='shop')content='<div class="list">'+catalog.map((c,i)=>'<div class="list-row"><div><strong>'+esc(c.name)+'</strong><small>'+collarRanks[i]+' • -'+Number(c.percent)+'% dano recebido</small></div>'+(c.price?'<button class="btn primary" data-collar-buy="'+esc(c.id)+'">'+money(c.price)+'</button>':'<button class="btn primary" data-collar-tab="forge">Forja</button>')+'</div>').join('')+'</div>';
  if(tab==='inventory')content='<div class="list">'+catalog.map((c,i)=>'<div class="list-row"><div><strong>'+esc(c.name)+'</strong><small>'+collarRanks[i]+' • '+collarFree(c.id)+' livre(s) • '+pets.filter(p=>p.collar_id===c.id).length+' equipada(s)</small></div></div>').join('')+'</div>';
  if(tab==='forge'){
    const cash=Number(ui.data?.profile?.cash||0)+Number(ui.data?.profile?.bank||0);
    content='<h4>🔴 Coração de Adamantium • -25%</h4><div class="list">'+collarMaterials.map(([id,label,n])=>'<div class="list-row"><span>'+esc(label)+'</span><strong>'+(collarFree(id)>=n?'✅ ':'❌ ')+num(collarFree(id))+'/'+num(n)+' • faltam '+num(Math.max(0,n-collarFree(id)))+'</strong></div>').join('')+'<div class="list-row"><span>Custo</span><strong>'+money(500000)+' • Saldo '+money(cash)+'</strong></div></div><button class="btn primary" data-collar-craft>Fabricar</button>';
  }
  if(tab==='equip'||tab==='remove'){
    const slots=petTeamSavedIds(),eligible=pets.filter(p=>tab!=='remove'||p.collar_id).sort((a,b)=>(slots.includes(Number(a.id))?slots.indexOf(Number(a.id)):99)-(slots.includes(Number(b.id))?slots.indexOf(Number(b.id)):99)||Number(a.id)-Number(b.id));
    const pages=Math.max(1,Math.ceil(eligible.length/5)),page=Math.min(Math.max(0,Number(ui.collarPage||0)),pages-1);
    content='<div class="list">'+(eligible.slice(page*5,page*5+5).map(p=>'<div class="list-row"><div><strong>'+esc(p.name)+'</strong>'+(tab==='equip'?petCollarControls(p):'<p>'+esc(collarName(catalog.find(c=>c.id===p.collar_id)))+'</p><button class="btn" data-collar-remove="'+Number(p.id)+'">Remover coleira</button>')+'</div></div>').join('')||'<p>Nenhum pet disponível.</p>')+'</div><div class="pet-actions">'+(page>0?'<button class="btn" data-collar-page="'+(page-1)+'">Anterior</button>':'')+'<span>Página '+(page+1)+'/'+pages+'</span>'+(page+1<pages?'<button class="btn" data-collar-page="'+(page+1)+'">Próxima</button>':'')+'</div>';
  }
  if(tab==='info')content='<p>Uma coleira por pet. Reduz somente o dano recebido pelo próprio companheiro nas Raids e Boss. Não transfere atributos ao jogador. Trocas durante atividades bloqueadas pelo sistema.</p>';
  return '<div class="section card" id="petCollarCentral"><div class="section-title"><h3>🛡️ Central de coleiras</h3><small>'+protectedCount+'/'+pets.length+' pets protegidos • '+(protectedCount+catalog.reduce((n,c)=>n+collarFree(c.id),0))+' coleiras adquiridas</small></div>'+nav+content+'</div>';
}
function ownedPetCard(p){
  const cat=catalogPets().find(x=>x.species===p.species);
  const active=Boolean(p.active);
  const hp=Number(p.hp||0), maxHp=Math.max(1,Number(p.max_hp||1));
  const energy=Math.max(0,Number(p.energy||0));
  const maxEnergy=Math.max(1,Number(p.max_energy||100));
  const energyItems=itemCount('energetico_pet');
  const energyButton=active
    ? '<button class="btn '+(energy<maxEnergy && energyItems>0?'good':'')+'" data-pet-card-energy type="button" '+
       (energy>=maxEnergy||energyItems<=0?'disabled':'')+'>'+
       (energy>=maxEnergy?'⚡ Energia cheia':energyItems<=0?'⚡ Sem Energético Pet':'⚡ Recuperar energia (×'+energyItems+')')+
      '</button>'
    : '';
  const healButton=hp<maxHp
    ? '<button class="btn heal" data-pet-card-heal="'+p.id+'">❤️ Curar</button>'
    : '<button class="btn" disabled>❤️ HP cheio</button>';
  return '<div class="card pet-card owned">'+petPortrait(p.species)+
    '<div class="tag-row"><span class="tag '+(active?'good':'')+'">'+(active?'ATIVO':'COLEÇÃO')+'</span><span class="tag">'+esc(cat&&cat.style||'Pet')+'</span></div>'+
    '<h3>'+esc(p.name||cat&&cat.label||titleCase(p.species))+'</h3>'+
    '<p>'+esc(petSpeciesName(p.species))+' • Lv.'+num(p.level)+' • XP '+num(p.xp)+' • Poder '+num(p.power)+'</p>'+
    '<div class="pet-vitals"><div><span>❤️ HP</span><strong>'+num(hp)+'/'+num(maxHp)+'</strong><div class="progress"><span style="width:'+pct(hp/maxHp*100)+'%"></span></div></div>'+
    '<div><span>⚡ Energia</span><strong>'+num(p.energy)+'/'+num(p.max_energy||100)+'</strong><div class="progress"><span style="width:'+pct(Number(p.energy||0)/Math.max(1,Number(p.max_energy||100))*100)+'%"></span></div></div></div>'+
    '<div class="pet-needs"><span>🍗 '+num(p.hunger)+'/100</span><span>🧼 '+num(p.hygiene)+'/100</span></div>'+
    '<p>'+esc(specialtyText(cat))+'</p>'+petCollarControls(p)+
    '<div class="pet-actions">'+
      healButton+energyButton+
      (!active?'<button class="btn good" data-pet-select="'+p.id+'">Usar pet</button>':'')+
      '<div class="pet-rename-inline"><input data-pet-name="'+p.id+'" maxlength="24" value="'+esc(p.name||'')+'" placeholder="Nome do pet"><button class="btn" type="button" data-pet-rename="'+p.id+'">✏️ Renomear • R$ 1.000</button></div>'+
      (active?'<button class="btn good" data-pet-action="descansar">Descansar</button><button class="btn" data-pet-action="alimentar">Alimentar</button><button class="btn" data-pet-action="banho">Banho</button><button class="btn" data-pet-action="passear">Passear</button><button class="btn" data-pet-action="treinar">Treinar</button>':'')+
    '</div>'+
  '</div>';
}
function catalogPetCard(p){
  // Somente invocações especiais: adoção comum não é uma ação da Web.
  if(p.source!=='raid')return '';
  const owned=collection().some(x=>x.species===p.species);
  const cost=Number(p.summonCost||100);
  const materialQty=itemCount(p.materialId);
  const can=materialQty>=cost;
  return '<div class="card catalog-card">'+petPortrait(p.species)+
    '<div class="tag-row"><span class="tag legendary">RAID / INVOCAÇÃO</span><span class="tag">'+esc(p.style||'')+'</span>'+(owned?'<span class="tag good">NA COLEÇÃO</span>':'')+'</div>'+
    '<h3>'+esc(p.label||p.name||titleCase(p.species))+'</h3>'+
    '<p>'+esc(specialtyText(p))+'</p>'+
    '<p>Raid Lv.'+num(p.raidLevel)+' • Chance '+num(p.chance)+'% • '+esc(p.materialName)+' '+materialQty+'/'+cost+'</p>'+
    '<div class="pet-actions"><button class="btn '+(can?'primary':'')+'" '+(can?'':'disabled')+' data-pet-summon="'+esc(p.materialId)+'">Invocar</button></div>'+
  '</div>';
}

function renderClassSkillGuide(){
  const g=ui.data?.classSkillGuide;
  if(!g)return '';
  const percent=v=>new Intl.NumberFormat('pt-BR',{maximumFractionDigits:2}).format(Number(v||0)*100);
  return '<section class="card section"><div class="section-title"><h3>📜 Habilidades — '+esc(g.className)+'</h3><span class="tag good">Despertar '+num(g.stage)+'/5</span></div>'+
    (!g.active?'<p>Classe preservada, inativa enquanto o herói estiver equipado.</p>':'')+
    (g.passive?'<p><strong>⚜️ '+esc(g.passive.name)+'</strong> — '+esc(g.passive.description)+'</p>':'')+
    '<p>⚔️ PvP: bônus de função +'+percent(g.pvpRole.attack)+'% dano / -'+percent(g.pvpRole.defense)+'% dano recebido.</p>'+
    g.skills.map(s=>'<details class="stone-rules" '+(s.unlocked?'open':'')+'><summary>'+(s.unlocked?'✅':'🔒')+' Despertar '+esc(s.roman)+' — '+esc(s.name)+'</summary>'+
      (s.unlocked?'<p><strong>🐉 '+esc(g.pveContext)+'</strong>: '+esc(s.pve)+'</p>'+(s.pvp?'<p><strong>⚔️ PvP / Arena</strong>: '+esc(s.pvp)+'</p>':''):'<p>Ainda não desbloqueado.</p>')+'</details>').join('')+
    '<small>'+esc(g.pvpNote)+'</small></section>';
}
function renderCharacter(){
  const selected=selectedCharacter();
  const activeHero=activePlayableHero();
  const heroVisual=activeHero?{id:activeHero.id,name:activeHero.name,isHero:true}:null;
  const heroBanner=activeHero?'<section class="card collab-current-hero"><div class="collab-current-art">'+characterVisual(heroVisual,'collab-current-portrait')+'</div><div class="collab-current-content"><span class="tag good">⚔️ HERÓI ATIVO</span><h3>'+esc(activeHero.name)+'</h3><p>🌟 Nível '+num(activeHero.petLevel||1)+'/100 • Maestria '+num(activeHero.masteryStage||1)+'/5</p><p>Classe '+esc(selected.name)+' preservada enquanto o herói combate.</p><button class="btn" data-character-select="__class__">↩ Voltar à classe</button></div></section>':'';
  const cp=profile();
  const applied=Boolean(cp.class_applied);
  const currentRule=classRule(selected.id);
  const scrolls=Number(cp.class_scrolls||0);
  const reclassNotice=!applied
    ? '<div class="notice good"><strong>Primeira classe grátis.</strong><br>Depois de confirmar, cada nova troca exige 1 Pergaminho de Reclassificação, sem tempo de espera.</div>'
    : '<div class="notice"><strong>Troca de classe disponível.</strong><br>Custa 1 Pergaminho de Reclassificação por troca, sem recarga • Pergaminhos: '+num(scrolls)+'</div>';

  return '<div class="page-head"><div><h2>Seu personagem</h2><p>Cada classe tem uma distribuição própria de HP, ATK, DEF e SPD. Não existem mais bônus negativos nem atributo zerado.</p></div><span class="tag '+(applied?'good':'')+'">'+esc(applied?selected.name+' ativo':'Escolha sua classe')+'</span></div>'+
    reclassNotice+heroBanner+renderClassSkillGuide()+
    '<div class="card class-current"><div class="section-title"><div><h3>Status atual</h3><small>'+(currentRule?esc(currentRule.role):'Sem classe aplicada')+'</small></div><button class="btn heal" data-player-heal '+(Number(cp.effective_hp||cp.hp)>=Number(cp.effective_max_hp||cp.max_hp)?'disabled':'')+'>'+(Number(cp.effective_hp||cp.hp)>=Number(cp.effective_max_hp||cp.max_hp)?'❤️ HP cheio':'❤️ Curar personagem')+'</button></div>'+
      '<div class="stat-strip"><span>❤️ '+num(cp.effective_hp||cp.hp)+'/'+num(cp.effective_max_hp||cp.max_hp)+'</span><span>⚔️ '+num(cp.effective_atk||cp.atk)+'</span><span>🛡️ '+num(cp.effective_def||cp.def)+'</span><span>💨 '+num(cp.effective_spd||cp.spd)+'</span></div>'+
      '<div class="character-equipment-summary">'+INVENTORY_GROUPS.filter(([key])=>EQUIPMENT_GROUP_KEYS.has(key)).map(([key,label])=>'<span>'+label+': <strong>'+equipmentSlotText(key)+'</strong></span>').join('')+'</div>'+
    '</div>'+
    '<div class="character-grid">'+CHARACTER_ART.filter(ch=>Boolean(classRule(ch.id))||(applied&&ch.id===selected.id)).map(ch=>{
      const rule=classRule(ch.id)||{};
      const active=applied&&ch.id===selected.id;
      const locked=Boolean(activeHero)||(applied&&!active&&scrolls<1);
      const stats=[
        '❤️ +'+num(rule.hp||0)+' HP',
        '⚔️ +'+num(rule.atk||0)+' ATK',
        '🛡️ +'+num(rule.def||0)+' DEF',
        '💨 +'+num(rule.spd||0)+' SPD'
      ];
      let label='Escolher classe';
      if(active) label='Selecionado';
      else if(applied&&scrolls<1) label='Precisa de Pergaminho';
      else if(applied) label='Trocar classe';
      return '<div class="card character-card '+(active?'selected':'')+'">'+
        '<div class="character-art">'+artSprite(ch.sprite,'character-official-art',ch.name)+'</div>'+
        '<div class="tag-row"><span class="tag">'+esc(rule.role||ch.role)+'</span>'+(active?'<span class="tag good">ATIVO</span>':'')+'</div>'+
        '<h3>'+esc(ch.name)+'</h3><p>'+esc(rule.description||ch.desc)+'</p>'+
        '<div class="class-bonuses">'+stats.map(x=>'<span>'+x+'</span>').join('')+'</div>'+
        '<button class="btn '+(active?'good':'primary')+'" data-character-select="'+esc(ch.id)+'" '+(active||locked?'disabled':'')+'>'+esc(label)+'</button>'+
      '</div>';
    }).join('')+'</div>'+renderPlayableHeroes();
}

function renderPlayableHeroes(){
  const heroes=Array.isArray(ui.data?.heroes)?ui.data.heroes:[];
  if(!heroes.length)return '';
  const active=activePlayableHero();
  const items=heroes.map(h=>{
    const disabled=!h.owned||h.active;
    const label=h.active?'ATIVO':h.owned?'Usar como herói':'Não obtido';
    const art=COLLAB_HERO_ART[h.id]||null;
    const character=art?{...art,id:h.id,name:h.name||art.name,isHero:true}:null;
    return '<div class="card character-card collab-hero-card '+(h.active?'selected':'')+(!h.owned?' collab-locked':'')+'">'+
      '<div class="character-art collab-hero-card-art">'+(character?characterVisual(character,'character-official-art'):'')+'</div>'+
      '<div class="tag-row"><span class="tag">'+(h.owned?'Lv.'+num(h.petLevel||1)+'/100':'Bloqueado')+'</span>'+(h.active?'<span class="tag good">⚔️ ATIVO</span>':'')+'</div>'+
      '<h3>🌈 '+esc(h.name)+'</h3>'+
      '<p>'+(h.owned?'✅ Personagem desbloqueado • Maestria '+num(h.masteryStage||1)+'/5 • '+num(h.masteryXp||0)+' XP':'Herói ainda não obtido')+'</p>'+
      '<button class="btn '+(h.active?'good':'primary')+'" data-character-select="'+esc(h.id)+'" '+(disabled?'disabled':'')+'>'+label+'</button>'+
      '</div>';
  }).join('');
  return '<section class="card"><h3>⚔️ Heróis jogáveis — 7 Pecados</h3>'+
    '<p>Seu herói ativo combate no lugar da classe. A classe e os Despertares ficam preservados. Retratos: arte oficial da série.</p>'+
    '<div class="character-grid">'+items+'</div>'+
    '<div class="hero-actions"><button class="btn" data-character-select="__class__" '+(active?'':'disabled')+'>↩ Voltar à minha classe</button></div>'+
    '</section>';
}

const PET_TEAM_SLOT_LABELS=['','Principal','Suporte','Reserva'];
const PET_TEAM_STYLES=[
  ['all','Todos'],['voador','🪽 Voadores'],['guardiao','🛡️ Guardiões'],
  ['predador','🐾 Predadores'],['mistico','✨ Místicos'],['coringa','🃏 Coringas']
];
function petTeamSavedIds(){
  const team=ui.data?.petTeam||[];
  return [1,2,3].map(slot=>Number(team.find(p=>Number(p.slot)===slot)?.id||0));
}
function petTeamDraftIds(){
  if(!Array.isArray(ui.petTeamDraft)||ui.petTeamDraft.length!==3)
    ui.petTeamDraft=petTeamSavedIds();
  return ui.petTeamDraft;
}
function petTeamHasChanges(){
  const existing=petTeamSavedIds();
  return petTeamDraftIds().some((id,i)=>Number(id||0)!==existing[i]);
}
function petTeamStyle(p){
  const cat=catalogPets().find(x=>x.species===p?.species);
  return String(cat?.teamStyle||cat?.style||'⚪ Sem estilo');
}
function petTeamStyleKey(p){
  const style=petTeamStyle(p).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  for(const key of ['voador','guardiao','predador','mistico','coringa'])
    if(style.includes(key))return key;
  return 'outro';
}
function petTeamSpecialty(p){
  const cat=catalogPets().find(x=>x.species===p?.species);
  return cat?.specialty||{};
}
function petTeamBonusValues(p){
  const sp=petTeamSpecialty(p);
  return sp.stats||(sp.stat?{[sp.stat]:Number(sp.base||0)}:{});
}
function petTeamPickerRows(){
  const chosen=petTeamDraftIds();
  const selectedSlot=Number(ui.petTeamPickerSlot||0);
  const otherPets=chosen.filter((_,i)=>i!==selectedSlot-1).map(id=>collection().find(p=>Number(p.id)===Number(id))).filter(Boolean);
  const normalize=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const term=normalize(ui.petTeamPickerQuery).trim();
  const filter=ui.petTeamPickerFilter;
  const byScore=p=>{
    const bonus=petTeamBonusValues(p);
    if(ui.petTeamPickerSort==='level')return Number(p.level||0);
    if(ui.petTeamPickerSort==='damage')return Number(bonus.damage||0);
    if(ui.petTeamPickerSort==='boss')return Number(bonus.bossDamage||0)+Number(bonus.damage||0);
    if(ui.petTeamPickerSort==='crit')return Number(bonus.crit||0);
    if(ui.petTeamPickerSort==='defense')return Number(bonus.defense||0);
    return Number(p.power||0);
  };
  return collection().filter(p=>{
    if(filter!=='all'&&petTeamStyleKey(p)!==filter)return false;
    if(!term)return true;
    return normalize([p.name,petSpeciesName(p.species),petTeamStyle(p),specialtyText(catalogPets().find(x=>x.species===p.species))].join(' ')).includes(term);
  }).sort((a,b)=>{
    if(ui.petTeamPickerSort==='name')return String(a.name||a.species).localeCompare(String(b.name||b.species),'pt-BR');
    return byScore(b)-byScore(a) || Number(b.level||0)-Number(a.level||0) || String(a.name).localeCompare(String(b.name),'pt-BR');
  }).map(p=>{
    const used=otherPets.some(x=>Number(x.id)===Number(p.id));
    const repeat=otherPets.some(x=>String(x.species)===String(p.species));
    const blocked=used||repeat;
    const chosenHere=Number(chosen[selectedSlot-1]||0)===Number(p.id);
    const catalog=catalogPets().find(x=>x.species===p.species);
    return '<button type="button" class="pet-picker-entry '+(chosenHere?'chosen':'')+'" data-team-pick-id="'+Number(p.id)+'" '+(blocked?'disabled':'')+'>'+
      '<span class="pet-picker-entry-portrait">'+petVisualMarkup(p.species,'pet-picker-portrait-art')+'</span>'+
      '<span class="pet-picker-entry-main">'+
        '<span class="pet-picker-entry-top"><strong>'+esc(p.name||petSpeciesName(p.species))+'</strong><small>Lv.'+num(p.level)+' • Poder '+num(p.power)+'</small></span>'+
        '<span class="pet-picker-entry-style">'+esc(petTeamStyle(p))+' • '+esc(petSpeciesName(p.species))+'</span>'+
        '<span class="pet-picker-entry-bonuses">'+esc(specialtyText(catalog)||'Sem bônus individual informado')+'</span>'+
        '<span class="pet-picker-entry-vitals">❤️ '+num(p.hp)+'/'+num(p.max_hp)+' &nbsp; ⚡ '+num(p.energy)+'/'+num(p.max_energy||100)+'</span>'+
        (blocked?'<span class="pet-picker-entry-blocked">'+(used?'Já selecionado em outro slot':'Espécie repetida no time')+'</span>':chosenHere?'<span class="pet-picker-entry-picked">✓ Selecionado neste slot</span>':'')+
      '</span></button>';
  }).join('')||'<div class="empty">Nenhum pet encontrado com esse filtro.</div>';
}
function petTeamPickerModal(){
  const slot=Number(ui.petTeamPickerSlot||0);
  if(![1,2,3].includes(slot))return '';
  const search=String(ui.petTeamPickerQuery||'');
  return '<div class="pet-picker-overlay" data-pet-picker-overlay>'+
    '<section class="pet-picker-dialog" role="dialog" aria-modal="true" aria-label="Escolher pet para '+PET_TEAM_SLOT_LABELS[slot]+'">'+
      '<div class="pet-picker-header"><div><p class="eyebrow">MONTAR TIME PET</p><h2>Escolher '+PET_TEAM_SLOT_LABELS[slot]+'</h2><small>Compare estilo, bônus, HP, energia e poder antes de equipar.</small></div>'+
      '<button class="btn" type="button" data-pet-picker-close aria-label="Fechar escolha de pet">✕</button></div>'+
      '<label class="pet-picker-search-label" for="team-pet-search">🔎 Pesquisar pet, espécie ou bônus</label>'+
      '<input id="team-pet-search" class="pet-picker-search" data-pet-picker-search placeholder="Ex.: Voador, dano, Grifo..." value="'+esc(search)+'" autocomplete="off">'+
      '<div class="pet-picker-controls"><div class="pet-picker-filters">'+PET_TEAM_STYLES.map(([key,label])=>'<button class="pet-picker-filter '+(ui.petTeamPickerFilter===key?'active':'')+'" type="button" data-pet-picker-filter="'+key+'">'+label+'</button>').join('')+'</div>'+
        '<label class="pet-picker-order">Ordenar por <select data-pet-picker-sort>'+
          [['power','Maior poder'],['level','Maior nível'],['damage','Mais dano'],['boss','Bônus Boss/dano'],['crit','Mais crítico'],['defense','Mais defesa'],['name','Nome A–Z']]
            .map(([id,label])=>'<option value="'+id+'" '+(ui.petTeamPickerSort===id?'selected':'')+'>'+label+'</option>').join('')+
        '</select></label></div>'+
      '<div class="pet-picker-results" data-pet-picker-results>'+petTeamPickerRows()+'</div>'+
      (slot!==1?'<button class="btn pet-picker-clear" type="button" data-pet-picker-clear>Deixar '+PET_TEAM_SLOT_LABELS[slot]+' vazio</button>':'')+
    '</section></div>';
}
function petTeamPreviewMarkup(){
  const draft=petTeamDraftIds();
  const selected=draft.map(id=>collection().find(p=>Number(p.id)===Number(id))).filter(Boolean);
  const styles=selected.map(p=>petTeamStyle(p));
  const needsSave=petTeamHasChanges();
  const missingMain=!draft[0],missingSupport=Boolean(draft[2]&&!draft[1]);
  const dupSpecies=new Set(selected.map(p=>String(p.species))).size!==selected.length;
  const invalid=missingMain||missingSupport||dupSpecies;
  const complete=selected.length===3 && !invalid;
  const tally=[...new Set(styles)].map(style=>'<span class="pet-team-style-pill">'+esc(style)+' '+styles.filter(x=>x===style).length+'/3</span>').join('');
  const key=draft.join(',');
  const server=needsSave ? (ui.petTeamPreviewKey===key?ui.petTeamPreview:null) : ui.data?.petTeamSynergy;
  let detail;
  if(invalid)detail=missingMain?'Selecione o pet Principal.':missingSupport?'Escolha o Suporte antes da Reserva.':'Espécie repetida: escolha pets de espécies diferentes.';
  else if(needsSave&&ui.petTeamPreviewKey!==key) detail='Consultando a sinergia exata do servidor…';
  else if(server?.text) detail='<strong>'+esc(server.label||'Bônus especial')+'</strong><span>'+esc(server.text)+'</span>';
  else if(!complete) detail='Escolha até 3 espécies diferentes. Para a sinergia de estilo, combine três Voadores, Guardiões, Predadores ou Místicos.';
  else detail='Sem sinergia de estilo nesta combinação. Cada pet mantém seus bônus individuais.';
  return '<div class="pet-team-preview '+(server?.text&&!invalid?'activated':'')+'">'+
    '<div class="pet-team-preview-header"><strong>✨ Sinergia do time</strong><span class="tag '+(needsSave?'':'good')+'">'+(needsSave?'PRÉVIA • NÃO SALVA':'TIME ATUAL')+'</span></div>'+
    '<div class="pet-team-style-counts">'+tally+'</div><p>'+detail+'</p>'+
    (needsSave?'<small>Esta é só uma prévia. Nada muda no RPG até tocar em Salvar time.</small>':'')+
  '</div>';
}
async function requestPetTeamPreview(){
  const draft=[...petTeamDraftIds()];
  const key=draft.join(',');
  const current=++ui.petTeamPreviewRequest;
  const selected=draft.filter(Boolean);
  ui.petTeamPreview=null;
  ui.petTeamPreviewKey='';
  if(!selected.length||!draft[0]||(draft[2]&&!draft[1]))return;
  try{
    const response=await api('/api/v1/me/pet-team-preview?ids='+encodeURIComponent(selected.join(',')));
    if(current!==ui.petTeamPreviewRequest||petTeamDraftIds().join(',')!==key)return;
    ui.petTeamPreview=response.data?.synergy||null;
    ui.petTeamPreviewKey=key;
  }catch(err){
    if(current!==ui.petTeamPreviewRequest||petTeamDraftIds().join(',')!==key)return;
    ui.petTeamPreview={label:'Prévia indisponível',text:'Não foi possível consultar a sinergia. O servidor validará a escolha ao salvar.'};
    ui.petTeamPreviewKey=key;
  }
  if(ui.page==='pets'){
    const scrollY=window.scrollY;
    render();
    window.scrollTo(0,scrollY);
  }
}


function renderPets(){
  // Adoção comum foi desativada. Mesmo estados legados da aba "adopt" não a reabrem.
  if(ui.petTab!=='owned' && ui.petTab!=='raid') ui.petTab='owned';
  const raidCount=catalogPets().filter(x=>x.source==='raid').length;
  const tabs=[['owned','Minha coleção ('+collection().length+')'],['raid','✨ Raid / especiais ('+raidCount+')']];
  const rows=ui.petTab==='owned'
    ? collection().map(ownedPetCard)
    : catalogPets().filter(x=>x.source==='raid').map(catalogPetCard);

  const draft=petTeamDraftIds(),pets=collection();
  const teamSlot=slot=>{
    const p=pets.find(x=>Number(x.id)===Number(draft[slot-1]||0));
    const hp=p?Number(p.hp||0):0;
    const maxHp=p?Math.max(1,Number(p.max_hp||1)):1;
    const cat=p?catalogPets().find(x=>x.species===p.species):null;
    const status=p
      ? '<div class="team-pet-status">'+
          '<div class="team-pet-head"><strong>'+esc(p.name||petSpeciesName(p.species))+'</strong><small>Lv.'+num(p.level)+' • Poder '+num(p.power)+'</small></div>'+
          '<div class="pet-team-style-line">'+esc(petTeamStyle(p))+' • '+esc(petSpeciesName(p.species))+'</div>'+
          '<div class="pet-team-bonus-line">'+esc(specialtyText(cat)||'Sem bônus individual informado')+'</div>'+
          '<div class="team-pet-hp"><span>❤️ '+num(hp)+'/'+num(maxHp)+' • ⚡ '+num(p.energy)+'/'+num(p.max_energy||100)+'</span><div class="progress"><span style="width:'+pct(hp/maxHp*100)+'%"></span></div></div>'+
          (hp<maxHp?'<button class="btn heal" data-team-pet-heal="'+p.id+'">❤️ Curar agora</button>':'<button class="btn" disabled>❤️ HP cheio</button>')+
        '</div>'
      : '<div class="pet-team-no-pet">Nenhum pet escolhido para esta posição.</div>';
    return '<div class="team-slot pet-team-choice-slot">'+
      '<span>'+PET_TEAM_SLOT_LABELS[slot]+'</span>'+
      '<button class="pet-team-open" type="button" data-team-picker-open="'+slot+'">'+
        (p?'<span class="pet-team-open-avatar">'+petVisualMarkup(p.species,'pet-team-open-art')+'</span>':'<span class="pet-team-open-empty">＋</span>')+
        '<span class="pet-team-open-label"><strong>'+esc(p?.name||'Escolher pet')+'</strong><small>'+esc(p?petTeamStyle(p)+' • Lv.'+p.level:'Toque para comparar os pets')+'</small></span>'+
        '<span class="pet-team-open-edit">Alterar ›</span>'+
      '</button>'+status+'</div>';
  };
  const hasChanges=petTeamHasChanges();
  const slots=[...draft];
  const valid=Boolean(slots[0])&&(!slots[2]||Boolean(slots[1]))&&
    new Set(slots.filter(Boolean)).size===slots.filter(Boolean).length &&
    new Set(slots.filter(Boolean).map(id=>pets.find(p=>Number(p.id)===Number(id))?.species)).size===slots.filter(Boolean).length;
  return '<div class="page-head"><div><h2>Pets sincronizados</h2><p>Coleção e invocações sincronizadas com o WhatsApp.</p></div><div class="hero-actions"><button class="btn primary" type="button" data-pet-tab="raid">✨ Invocar pets de Raid</button><span class="tag good">'+raidCount+' pets de Raid</span></div></div>'+
    '<div class="tabs section pet-navigation-tabs" role="tablist" aria-label="Coleção e invocações">'+tabs.map(t=>'<button role="tab" aria-selected="'+(ui.petTab===t[0]?'true':'false')+'" class="tab '+(ui.petTab===t[0]?'active':'')+'" data-pet-tab="'+t[0]+'">'+t[1]+'</button>').join('')+'</div>'+
    (ui.petTab==='owned' ? '<div class="card pet-team-composer"><div class="section-title"><div><h3>🛡️ Montar Time Pet</h3><small>Escolha por estilo, bônus, poder e energia</small></div></div>'+
      '<div class="pet-team-slots">'+[1,2,3].map(teamSlot).join('')+'</div>'+
      '<div class="section">'+petTeamPreviewMarkup()+'</div>'+
      '<div class="pet-team-save-bar"><button class="btn primary" type="button" data-pet-team-save '+(!hasChanges||!valid||ui.petTeamSaving?'disabled':'')+'>'+(ui.petTeamSaving?'Salvando…':'✓ Salvar time')+'</button>'+
      (hasChanges?'<button class="btn" type="button" data-pet-team-reset>Desfazer escolhas</button>':'<small>Escolha os pets para comparar as sinergias antes de salvar.</small>')+'</div>'+
    '</div>' : '')+
    (ui.petTab==='owned'?petCollarShop():'')+
    (ui.petTab==='raid'?'<div class="section-title pet-raid-title"><h3>✨ Invocações lendárias de Raid</h3><small>Raids 10–70 • materiais e chances exibidos em cada pet</small></div>':'')+
    '<div class="grid cards">'+(rows.length?rows.join(''):'<div class="empty">'+(ui.petTab==='raid'?'Catálogo de Raids indisponível. Atualize a Web ou tente novamente.':'Nenhum pet na sua coleção.')+'</div>')+'</div>'+
    petTeamPickerModal();
}
function itemIcon(item){
  const map={weapon:'🗡️',armor:'🛡️',boots:'👢',consumable:'🧪',special:'💠'};
  if(String(item.item_id||item.id||'').includes('chave_raid')) return '🗝️';
  if(String(item.item_id||item.id||'').includes('caixa')) return '🎁';
  return map[item.category]||'📦';
}

function itemSpriteKey(item){
  const id=String(item&&((item.item_id||item.itemId||item.id)||'')||'');
  const name=String(item&&item.name||'');
  const category=String(item&&item.category||'');
  const raw=(id+' '+name+' '+category).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[_-]+/g,' ');

  const exact={
    pecados_lostvayne:'collab-lostvayne',pecados_courechouse:'collab-courechouse',
    pecados_rhitta:'collab-rhitta',pecados_chastiefol:'collab-chastiefol',
    pecados_gideon:'collab-gideon',pecados_herritt:'collab-herritt',pecados_aldan:'collab-aldan',
    pecados_armadura_meliodas:'collab-armadura-meliodas',pecados_armadura_ban:'collab-armadura-ban',
    pecados_armadura_escanor:'collab-armadura-escanor',pecados_armadura_king:'collab-armadura-king',
    pecados_armadura_diane:'collab-armadura-diane',pecados_armadura_gowther:'collab-armadura-gowther',
    pecados_armadura_merlin:'collab-armadura-merlin',
    espada_madeira:'item-espada-madeira',espada_ferro:'item-espada-ferro',espada_aco:'item-espada-aco',
    machado_guerra:'item-machado-guerra',katana_sombria:'item-katana-sombria',espada_flamas:'item-espada-flamas',
    sabre_runico:'item-sabre-runico',lamina_cacador:'item-lamina-cacador',espada_guardiao:'item-espada-guardiao',
    lanca_solar:'item-lanca-solar',garras_vazio:'item-garras-vazio',excalibur:'item-excalibur',katana_divina:'item-katana-divina',
    armadura_aco:'item-armadura-aco',armadura_samurai:'item-armadura-samurai',armadura_cavaleiro:'item-armadura-cavaleiro',
    armadura_dragao:'item-armadura-dragao',armadura_bastiao:'item-armadura-bastiao',manto_runico:'item-manto-runico',
    couraca_guardiao:'item-couraca-guardiao',manto_fenix:'item-manto-fenix',couraca_vulcanica:'item-couraca-vulcanica',
    armadura_vazio:'item-armadura-vazio',armadura_golem:'item-armadura-golem',armadura_divina:'item-armadura-divina',
    coroa_madrugada:'item-coroa-madrugada',colete_vital:'item-colete-vital',couraca_predador:'item-couraca-predador',
    armadura_colosso:'item-armadura-colosso',
    bota_cacador:'item-bota-cacador',bota_relampago:'item-bota-relampago',bota_celestial:'item-bota-celestial',
    energetico_pet:'item-energetico-pet',pocao_ressurreicao:'item-pocao-ressurreicao',selo_guardiao:'item-selo-guardiao',
    oleo_sombras:'item-oleo-sombras',elixir_disciplina:'item-elixir-disciplina',elixir_sombras:'item-elixir-sombras',
    pergaminho_experiencia:'item-pergaminho-experiencia',pergaminho_virtude:'item-pergaminho-virtude',
    tomo_proibido:'item-tomo-proibido',escama_vulcanica:'item-escama-vulcanica',
    nucleo_alpha_corrompido:'item-nucleo-alpha-corrompido',insignia_eclipse:'item-insignia-eclipse',marca_insone:'item-marca-insone',
    bota_leve:'fixed-bota-leve',bota_vento:'fixed-bota-vento',
    armadura_couro:'fixed-armadura-couro',armadura_ferro:'fixed-armadura-ferro',
    olho_abissal:'fixed-olho-abissal',nucleo_pedra:'fixed-nucleo-pedra',
    essencia_rei_abissal:'fixed-essencia-abissal',nucleo_titan:'fixed-nucleo-tita',
    pocao_p:'potion-small',pocao_m:'potion-medium',pocao_g:'potion-large',elixir_supremo:'potion-elixir',
    pocao_pet_comum:'pet-potion-small',pocao_pet_rara:'pet-potion-medium',pocao_pet_epica:'pet-potion-large',pocao_pet_suprema:'pet-potion-elixir',
    caixa_sorte:'box-luck',caixa_rara:'box-rare',caixa_epica:'box-epic',caixa_lendaria:'box-legendary',
    espada_eclipse:'weapon-eclipse',lamina_abissal:'weapon-abyss',tridente_tempestade:'weapon-trident',
    foice_carmesim:'weapon-scythe',martelo_golem:'weapon-hammer',
    armadura_abissal:'armor-abyss',armadura_celestial:'armor-celestial',
    armadura_eclipse:'armor-obsidian',armadura_titan:'armor-titan',
    pergaminho_reclassificacao:'special-scroll',
    chave_raid_10:'key-10',chave_raid_15:'key-15',chave_raid_20:'key-20',chave_raid_25:'key-25',
    chave_raid_30:'key-30',chave_raid_40:'key-40',chave_raid_50:'key-50',
    fragmento_alpha:'material-alpha',essencia_abissal:'material-abyss',
    cristal_ancestral:'material-ancestral',nucleo_celestial:'material-celestial',
    fragmento_celestial:'material-celestial'
  };
  if(FINAL_ITEM_SPRITES[id]||EVENT_ITEM_SPRITES[id]) return id;
  if(exact[id]) return exact[id];

  if(raw.includes('chave')&&raw.includes('raid')){
    const lv=Number((raw.match(/\b(10|15|20|25|30|40|50)\b/)||[])[1]||10);
    return 'key-'+lv;
  }
  if(raw.includes('fragmento alpha')) return 'material-alpha';
  if(raw.includes('essencia abiss')) return 'material-abyss';
  if(raw.includes('cristal ancestral')) return 'material-ancestral';
  if(raw.includes('nucleo celestial')) return 'material-celestial';
  if(raw.includes('nucleo alpha')||raw.includes('corrompido')) return 'special-essence';
  if(raw.includes('fragmento celestial')) return 'material-celestial';
  if(raw.includes('nucleo titan')||raw.includes('nucleo do tita')) return 'fixed-nucleo-tita';
  if(raw.includes('nucleo pedra')||raw.includes('nucleo de pedra')) return 'fixed-nucleo-pedra';
  if(raw.includes('escama vulcanica')) return 'special-essence';
  if(raw.includes('olho abissal')) return 'fixed-olho-abissal';
  if(raw.includes('essencia rei abissal')) return 'fixed-essencia-abissal';

  if(category==='weapon'){
    if(raw.includes('espada')&&raw.includes('eclipse')) return 'weapon-eclipse';
    if(raw.includes('lamina')&&raw.includes('abiss')) return 'weapon-abyss';
    if(raw.includes('tridente')) return 'weapon-trident';
    if(raw.includes('foice')) return 'weapon-scythe';
    if(raw.includes('martelo')||raw.includes('machado')) return 'weapon-hammer';
    if(raw.includes('arco')) return 'weapon-bow';
  }

  if(category==='armor'){
    if(raw.includes('samurai')) return 'char-samurai';
    if(raw.includes('cavaleiro')) return 'char-paladin';
    if(raw.includes('dragao')||raw.includes('fenix')||raw.includes('vulcan')) return 'armor-chaos';
    if(raw.includes('abiss')||raw.includes('vazio')) return 'armor-abyss';
    if(raw.includes('celestial')||raw.includes('divina')) return 'armor-celestial';
    if(raw.includes('leviata')||raw.includes('runico')) return 'armor-leviathan';
    if(raw.includes('obsidiana')||raw.includes('eclipse')||raw.includes('predador')) return 'armor-obsidian';
    if(raw.includes('tita')||raw.includes('golem')||raw.includes('colosso')||raw.includes('guardiao')||raw.includes('bastiao')) return 'armor-titan';
  }

  if(raw.includes('invocar pet')||raw.includes('invocacao')||raw.includes('summon')) return 'special-summon';
  if(raw.includes('alma ancestral')) return 'special-soul';
  if(raw.includes('pedra')&&raw.includes('up')) return 'special-up';
  if(raw.includes('pergaminho')) return 'special-scroll';
  if(raw.includes('ticket')&&raw.includes('raid')) return 'special-ticket';
  if(raw.includes('essencia epic')) return 'special-essence';

  // Fallback visual real: nenhum item conhecido deve cair em emoji/texto puro.
  // Quando não houver arte exclusiva, usamos o sprite oficial mais próximo da categoria.
  if(category==='weapon') return raw.includes('arco')?'weapon-bow':raw.includes('martelo')||raw.includes('machado')?'weapon-hammer':'weapon-eclipse';
  if(category==='armor') return 'armor-titan';
  if(category==='boots') return raw.includes('vento')||raw.includes('relamp')||raw.includes('celestial')?'fixed-bota-vento':'fixed-bota-leve';
  if(category==='helmet') return '';
  if(category==='box') return 'box-luck';
  if(category==='consumable'||category==='potion') return 'potion-small';
  if(category==='pet_potion') return 'pet-potion-small';
  if(category==='material') return raw.includes('abiss')?'material-abyss':raw.includes('celest')?'material-celestial':raw.includes('ancestr')?'material-ancestral':'material-alpha';
  if(category==='special'||category==='raid') return 'special-essence';
  return 'special-essence';
}
function itemFallbackVisual(item){
  const id=String(item&&((item.item_id||item.itemId||item.id)||'')||'').toLowerCase();
  const raw=(id+' '+String(item&&item.name||'')).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const category=String(item&&item.category||'').toLowerCase();
  const exact={
    espada_madeira:['🪵🗡️','Espada de Madeira'],
    espada_ferro:['⚙️🗡️','Espada de Ferro'],
    espada_aco:['⚔️','Espada de Aço'],
    sword_wood:['🪵🗡️','Espada de Madeira'],
    sword_iron:['⚙️🗡️','Espada de Ferro'],
    sword_steel:['⚔️','Espada de Aço'],
    sword_mythril:['✨⚔️','Espada de Mithril'],
    armadura_couro:['🟤🛡️','Armadura de Couro'],
    armadura_ferro:['⚙️🛡️','Armadura de Ferro'],
    armadura_aco:['🔷🛡️','Armadura de Aço'],
    bota_leve:['🥾','Bota Leve'],
    bota_vento:['💨🥾','Bota do Vento'],
    bota_cacador:['🏹🥾','Bota do Caçador'],
    bota_relampago:['⚡🥾','Bota do Relâmpago'],
    bota_celestial:['✨🥾','Bota Celestial'],
    nucleo_pedra:['🪨💎','Núcleo de Pedra'],
    escama_vulcanica:['🔥🧩','Escama Vulcânica'],
    olho_abissal:['👁️🟣','Olho Abissal'],
    nucleo_titan:['🟠💎','Núcleo do Titã'],
    essencia_rei_abissal:['🟣🔥','Essência Abissal'],
    fragmento_celestial:['🔷💎','Fragmento Celestial']
  };
  if(exact[id]) return exact[id];
  if(raw.includes('fragmento')) return ['💎','Fragmento'];
  if(raw.includes('nucleo')) return ['🔶','Núcleo'];
  if(raw.includes('essencia')) return ['🔮','Essência'];
  if(raw.includes('escama')) return ['🔥','Escama'];
  if(category==='weapon') return ['🗡️','Arma'];
  if(category==='armor') return ['🛡️','Armadura'];
  if(category==='boots') return ['🥾','Botas'];
  if(category==='helmet') return ['🪖','Elmo'];
  if(category==='shield') return ['🛡️','Escudo'];
  if(category==='material'||category==='special') return ['💎','Material'];
  if(category==='consumable'||category==='potion') return ['🧪','Consumível'];
  return ['💠','Item'];
}
function itemCroppedSprite(key,className,label){
  const final=FINAL_ITEM_SPRITES[key];
  const event=EVENT_ITEM_SPRITES[key];
  const eventSheet=event?EVENT_ITEM_ART_SHEETS[event[0]]:null;
  const collab=COLLAB_ITEM_SPRITES[key];
  const dedicated=ITEM_DEDICATED_SPRITES[key];
  const fixed=FIXED_SPRITES[key];
  const b=final||(event?event.slice(1):(collab?collab.slice(1):(dedicated?dedicated.slice(1):(fixed||OFFICIAL_SPRITES[key]))));
  if(!b) return '';
  const sheet=final?FINAL_ITEM_ART_SHEET:(eventSheet?eventSheet.url:(collab?COLLAB_ITEM_ART_SHEETS[collab[0]]:(dedicated?ITEM_ART_SHEETS[dedicated[0]]:(fixed?FIXED_ART_SHEET:OFFICIAL_ART_SHEET))));
  const sw=final?FINAL_ITEM_ART_W:(eventSheet?eventSheet.w:(collab?COLLAB_ITEM_ART_W:(dedicated?ITEM_ART_W:(fixed?FIXED_ART_W:OFFICIAL_ART_W))));
  const sh=final?FINAL_ITEM_ART_H:(eventSheet?eventSheet.h:(collab?COLLAB_ITEM_ART_H:(dedicated?ITEM_ART_H:(fixed?FIXED_ART_H:OFFICIAL_ART_H))));
  const x=Number(b[0]),y=Number(b[1]),w=Number(b[2]),h=Number(b[3]);
  const sizeX=(sw/w)*100;
  const sizeY=(sh/h)*100;
  const posX=sw===w?0:(x/(sw-w))*100;
  const posY=sh===h?0:(y/(sh-h))*100;
  return '<div class="item-cropped-art '+esc(className||'')+(final?' item-final-art':'')+'" role="img" aria-label="'+esc(label||key)+'" '+
    'style="aspect-ratio:'+w+'/'+h+';background-image:url(\''+esc(sheet)+'\');background-size:'+sizeX+'% '+sizeY+'%;background-position:'+posX+'% '+posY+'%"></div>';
}
const LEGACY_ITEM_ART={lootbox_std:'/assets/items/lootbox_std.svg',natal_lamina_noel_20261225:'/assets/items/natal_lamina_noel_20261225.svg'};

function itemArtMarkup(item){
  const id=String(item?.item_id||item?.id||'').toLowerCase();
  if(LEGACY_ITEM_ART[id]) return '<div class="item-art"><img class="item-dedicated-art" src="'+LEGACY_ITEM_ART[id]+'" alt="'+esc(itemDisplayName(item))+'" loading="lazy"></div>';
  const category=String(item?.category||'').toLowerCase();
  if((category==='helmet'||category==='shield')&&!FINAL_ITEM_SPRITES[id]&&!EVENT_ITEM_SPRITES[id]){
    const shape=category==='helmet'?'<path d="M12 30V22a20 20 0 0 1 40 0v8l-6 4v16l-14 9-14-9V34z"/><path d="M12 30h40M32 6v24M19 39h9m8 0h9M32 36v20"/>':'<path d="M32 5 55 14v19c0 13-10 22-23 27C19 55 9 46 9 33V14z"/><path d="M32 14 45 19v14c0 8-5 14-13 18-8-4-13-10-13-18V19zM32 14v37"/>';
    return '<div class="item-art item-gear-emblem"><svg viewBox="0 0 64 64" role="img" aria-label="'+esc(itemDisplayName(item))+'" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round">'+shape+'</svg></div>';
  }
  const key=itemSpriteKey(item);
  if(key) return '<div class="item-art">'+itemCroppedSprite(key,'item-official-art',item&&item.name||'Item')+'</div>';
  const visual=itemFallbackVisual(item);
  return '<div class="item-art item-art-fallback"><span>'+visual[0]+'</span><small>'+esc(visual[1])+'</small></div>';
}

function rarityLabel(value){
  const key=String(value||'common').toLowerCase();
  return ({common:'Comum',uncommon:'Incomum',rare:'Raro',epic:'Épico',legendary:'Lendário',event:'Evento'}[key]||titleCase(key));
}
function categoryLabel(value){
  const key=String(value||'item').toLowerCase();
  return ({weapon:'Arma',armor:'Armadura',boots:'Botas',helmet:'Elmo',shield:'Escudo',consumable:'Consumível',special:'Especial',material:'Material',potion:'Poção',pet_potion:'Cura Pet',pet_energy:'Energia Pet',box:'Caixa',raid:'Raid'}[key]||titleCase(key));
}
function itemDisplayName(item){
  const name=String(item&&item.name||'Item');
  const key=name.trim().toLowerCase();
  const map={
    'wooden sword':'Espada de Madeira',
    'iron sword':'Espada de Ferro',
    'steel sword':'Espada de Aço',
    'mythril sword':'Espada de Mithril',
    'steel armor':'Armadura de Aço',
    'bank upgrade':'Melhoria Bancária',
    'premium 7 hari':'Premium 7 dias'
  };
  return map[key]||name;
}
function itemDisplayDescription(item){
  const name=String(item&&item.name||'').trim().toLowerCase();
  if(String(item&&item.id||'')==='lootbox_std') return 'Abra para receber uma recompensa aleatória.';
  const map={
    'wooden sword':'Arma básica. +5 ATK.',
    'iron sword':'Arma reforçada. +15 ATK.',
    'steel sword':'Arma rara. +30 ATK.',
    'mythril sword':'Arma épica de Mithril. +70 ATK.',
    'steel armor':'Armadura de aço.',
    'bank upgrade':'Aumenta o limite do banco em R$ 50.000.',
    'premium 7 hari':'Acesso Premium por 7 dias.'
  };
  const description=String(item&&item.description||'');
  return map[name]||description.replace(/item random gacha|random gacha|gacha/gi,'recompensa aleatória');
}
function inventoryBucket(item){
  const id=String(item?.item_id||item?.id||'').toLowerCase();
  const name=String(item?.name||'').toLowerCase();
  const cat=String(item?.category||'').toLowerCase();
  const description=String(item?.description||'').toLowerCase();
  const text=(id+' '+name+' '+description).normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  if(ui.data?.rebootV2&&isFreeStoneId(id)) return 'freeStones';
  if(cat==='weapon') return 'weapons';
  if(cat==='armor') return 'armors';
  if(cat==='boots') return 'boots';
  if(cat==='helmet') return 'helmets';
  if(cat==='shield') return 'shields';
  if(cat==='box' || id.includes('caixa_') || id==='lootbox_std') return 'boxes';
  if(cat==='pet_potion'||cat==='pet_energy'||id.includes('pet_')||id==='energetico_pet') return 'pets';
  if(
    cat==='raid' ||
    id.includes('fragmento_raid') || id.includes('chave_raid') || id.startsWith('raid_') ||
    text.includes('fragmento') && (text.includes('raid') || text.includes('nucleo') || text.includes('celestial')) ||
    ['nucleo_pedra','escama_vulcanica','olho_abissal','nucleo_titan','essencia_rei_abissal','fragmento_celestial','nucleo_alpha_corrompido'].includes(id) ||
    text.includes('raid lv.') || text.includes('conquistado na raid') || text.includes('conquistada na raid')
  ) return 'raid';
  if(id.startsWith('insignia_')||id==='marca_insone') return 'relics';
  if(cat==='material') return 'materials';
  if(['consumable','potion','pet_potion','pet_energy'].includes(cat) || id.startsWith('pocao_') || id==='energetico_pet') return 'consumables';
  if(cat==='special') return 'special';
  return 'other';
}
const INVENTORY_GROUPS=[
  ['weapons','⚔️ Armas'],
  ['armors','🛡️ Armaduras'],
  ['boots','🥾 Botas'],
  ['helmets','🪖 Elmos'],
  ['shields','🛡️ Escudos'],
  ['freeStones','💎 Pedras livres'],
  ['consumables','🧪 Consumíveis'],
  ['pets','🐾 Pets / Itens de Pet'],
  ['boxes','📦 Caixas'],
  ['raid','⚔️ Itens de Raid'],
  ['materials','🧩 Materiais'],
  ['relics','⚜️ Insígnias'],
  ['special','✨ Itens especiais'],
  ['other','🎒 Outros itens']
];
const EQUIPMENT_GROUP_KEYS=new Set(['weapons','armors','boots','helmets','shields']);
function equipmentSlotData(key){
  const p=ui.data?.combatProfile||ui.data?.profile||{};
  const inv=ui.data?.inventory||[];
  const fields={weapons:['weapon_id','weapon_name','weapon_level','weapon_stars'],armors:['armor_id','armor_name','armor_level','armor_stars'],boots:['boot_id','boot_name','boot_level','boot_stars'],helmets:['helmet_id','helmet_name','helmet_level','helmet_stars'],shields:['shield_id','shield_name','shield_level','shield_stars']};
  const [idField,nameField,levelField,starsField]=fields[key];
  const id=p[idField];
  const item=id?inv.find(i=>i.item_id===id&&i.category===({weapons:'weapon',armors:'armor',boots:'boots',helmets:'helmet',shields:'shield'}[key])):inv.find(i=>i.equipped&&inventoryBucket(i)===key);
  if(!id&&!item) return null;
  return {item:item||{item_id:id,name:p[nameField]||id,category:({weapons:'weapon',armors:'armor',boots:'boots',helmets:'helmet',shields:'shield'}[key])},
    level:p[levelField]??item?.equipment_level,stars:Number(p[starsField]??item?.equipment_stats?.stars??1)>1?Number(p[starsField]??item?.equipment_stats?.stars):null};
}
function equipmentSlotText(key){
  const slot=equipmentSlotData(key);
  return slot?esc(itemDisplayName(slot.item))+(slot.level!=null?' Lv.'+num(slot.level):'')+(slot.stars!=null?' • '+num(slot.stars)+' ⭐':''):'Vazio';
}
function duelGearProtection(p){
  const percent=v=>new Intl.NumberFormat('pt-BR',{maximumFractionDigits:2}).format(Number(v||0)*100);
  const values=[];
  if(p.pvp_crit!=null)values.push('🎯 '+percent(p.pvp_crit)+'% CRIT (sem pet)');
  if(p.shield_id)values.push('🛡️ −'+percent(p.shield_crit_resist)+' p.p. CRIT inimigo','−'+percent(p.shield_crit_guard)+'% bônus crítico');
  if(Number(p.enchant_damage)>0)values.push('💥 +'+percent(p.enchant_damage)+'% dano por encanto');
  return values.length?'<div class="duel-stats">'+values.map(v=>'<span>'+esc(v)+'</span>').join('')+'</div>':'';
}
function equipmentBonusMarkup(){
  const p=ui.data?.combatProfile||{};
  const specs=[['equipment_hp','❤️ HP'],['equipment_atk','⚔️ ATK'],['equipment_def','🛡️ DEF'],['equipment_spd','💨 SPD'],['equipment_crit','⚡ CRIT']];
  const values=specs.filter(([field])=>p[field]!=null).map(([field,label])=>'<span>'+label+' '+(field==='equipment_crit'?num(Number(p[field])*100)+'%':(Number(p[field])>=0?'+':'')+statInt(p[field]))+'</span>');
  const percent=v=>new Intl.NumberFormat('pt-BR',{maximumFractionDigits:2}).format(Number(v||0)*100);
  if(Number(p.equipment_dodge)>0)values.push('<span>🌀 +'+percent(p.equipment_dodge)+'% esquiva (bruta; teto 8% PvP/15% PvE)</span>');
  if(Number(p.enchant_damage)>0)values.push('<span>💥 +'+percent(p.enchant_damage)+'% dano</span>');
  if(Number(p.attack_pct_bonus)>0)values.push('<span>⚔️ +'+percent(p.attack_pct_bonus)+'% ATK (multiplicador)</span>');
  if(p.shield_id){values.push('<span>🛡️ −'+percent(p.shield_crit_resist)+' p.p. CRIT inimigo</span>','<span>🛡️ −'+percent(p.shield_crit_guard)+'% bônus dano crítico</span>');}
  return values.length?'<div class="equipment-total"><small>Bônus totais informados pelo servidor, incluindo encantamentos</small><div>'+values.join('')+'</div></div>':'';
}
function equipmentPanel(){
  return '<div class="equipment-panel"><div class="section-title"><h3>⚔️ Equipamentos</h3><small>Em uso no personagem</small></div><div class="equipment-slots">'+
    INVENTORY_GROUPS.filter(([key])=>EQUIPMENT_GROUP_KEYS.has(key)).map(([key,label])=>{
      const data=equipmentSlotData(key),item=data?.item;
      return '<button type="button" class="equipment-slot'+(item?' occupied':'')+'" data-equipment-slot="'+key+'"><span class="equipment-slot-label">'+label+'</span>'+
        (item?itemArtMarkup(item):'<span class="equipment-slot-empty">Vazio</span>')+
        '<strong>'+esc(item?itemDisplayName(item):'Vazio')+'</strong>'+
        (item?'<span class="equipment-slot-meta">'+(item.rarity?esc(rarityLabel(item.rarity)):'Equipamento')+(data.level!=null?' • Lv.'+num(data.level):'')+(data.stars!=null?' • '+num(data.stars)+' ⭐':'')+'</span>':'')+
        '<span class="tag '+(item?'good':'')+'">'+(item?'🔒 Equipado':'Ver peças')+'</span></button>';
    }).join('')+'</div>'+equipmentBonusMarkup()+'</div>';
}
function inventoryLeveledStatsMarkup(item,equippedCopy=false){
  const stats=item?.equipment_current_stats||item?.equipment_stats;
  if(!stats||!['weapon','armor','boots','helmet','shield'].includes(String(item?.category||''))) return '';
  const parts=[];
  if(Number(stats.atk)>0) parts.push('⚔️ +'+statInt(stats.atk)+' ATK');
  if(Number(stats.def)>0) parts.push('🛡️ +'+statInt(stats.def)+' DEF');
  if(Number(stats.hp)>0) parts.push('❤️ +'+statInt(stats.hp)+' HP');
  if(Number(stats.spd)>0) parts.push('💨 +'+statInt(stats.spd)+' VEL');
  if(Number(stats.crit)>0) parts.push('🎯 +'+new Intl.NumberFormat('pt-BR',{maximumFractionDigits:2}).format(Number(stats.crit)*100)+'% CRIT');
  if(Number(stats.dodge)>0) parts.push('🌀 +'+new Intl.NumberFormat('pt-BR',{maximumFractionDigits:2}).format(Number(stats.dodge)*100)+'% esquiva');
  if(Number(stats.critResist)>0) parts.push('🛡️ −'+new Intl.NumberFormat('pt-BR',{maximumFractionDigits:2}).format(Number(stats.critResist)*100)+' p.p. CRIT inimigo');
  if(Number(stats.critGuard)>0) parts.push('🛡️ −'+new Intl.NumberFormat('pt-BR',{maximumFractionDigits:2}).format(Number(stats.critGuard)*100)+'% bônus dano crítico');
  const pct=v=>new Intl.NumberFormat('pt-BR',{maximumFractionDigits:2}).format(Number(v)*100);
  for(const [key,label] of [['atkPct','⚔️ ATK percentual'],['defPct','🛡️ DEF percentual'],['hpPct','❤️ HP percentual'],['damage','💥 DANO adicional']]){
    if(Number(stats[key])>0)parts.push('+'+pct(stats[key])+'% '+label);
  }
  if(!parts.length) return '';
  const current=Boolean(item.equipment_current_stats);
  return '<p class="item-bonus"><strong>'+(current?'Atributos atuais (nível + forja + pedras)':'Atributos por nível e forja (sem pedras)')+' • Lv.'+num(stats.level||item.equipment_level||1)+'</strong> • '+parts.join(' • ')+'</p>'+
    (equippedCopy?'':'<p class="muted">Atributos desta cópia, não somados ao equipamento em uso.</p>')+
    (current&&['atkPct','defPct','hpPct','damage'].some(key=>Number(stats[key])>0)?'<p class="muted">Bônus percentuais contribuem para o personagem, sujeitos aos limites globais.</p>':'');
}
function inventorySaleLimit(item){
  const available=Math.max(0,Math.trunc(Number(item?.quantity||0)));
  const activeRelic=ui.relicStatus?.active?.id===item?.item_id;
  return Math.min(9999,Math.max(0,available-(item?.equipped||activeRelic?1:0)),Math.max(0,Number(item?.sellable_quantity||0)));
}
function sellInventoryItem(itemId,qty){
  const item=(ui.data?.inventory||[]).find(i=>String(i.item_id)===String(itemId));
  const limit=item?inventorySaleLimit(item):0;
  if(!item||limit===0)return toast('Nenhuma cópia livre para venda. Desequipe antes de vender.');
  if(!Number.isSafeInteger(qty)||qty<1||qty>limit)
    return toast('Quantidade inválida. Escolha de 1 a '+limit+'.');
  const name=itemDisplayName(item);
  const special=['legendary','event'].includes(String(item.rarity||'').toLowerCase())||
    /collab|colab|evento/i.test(String(item.item_id||'')+' '+name)||
    item.sellable===false||Number(item.bound_quantity||0)>0;
  const upgraded=Number(item.equipment_level||1)>1||Number(item.forged_level||0)>0||
    (Array.isArray(item.upgraded_copies)&&item.upgraded_copies.length>0);
  const warning=special?'\n⚠️ Este item é especial, de collab, vinculado ou de evento.':'';
  const upgradeWarning=upgraded?'\n⚠️ A venda pode consumir cópias melhoradas/forjadas que não estejam equipadas.':'';
  const base=Number(item.sell_unit||0)*qty;
  const refund=Array.isArray(item.upgrade_refund_steps)?Math.floor(item.upgrade_refund_steps.filter(s=>s.at<=qty).reduce((n,s)=>n+Number(s.basis||0),0)/2):(!item.equipped&&qty===Number(item.quantity)?Number(item.upgrade_refund||0):0);
  const estimate=base+refund;
  const refundInfo=refund>0?'\nValor base: '+money(base)+' • Reembolso: '+money(refund):'';
  if(!confirm('Confirmar venda de '+qty+'× '+name+'?\nValor total estimado: '+money(estimate)+'.'+refundInfo+warning+upgradeWarning+'\nEsta operação não pode ser desfeita.'))return;
  doAction('item.sell',{itemId,qty},{}).catch(()=>{});
}
// Each equipment tier represents distinct physical copies; the effective copy is protected.
function inventoryEquipmentCopies(i){
  if(!['weapon','armor','boots','helmet','shield'].includes(i.category)) return {equipped:i.equipped?[{...i,quantity:1}]:[],available:[{...i,quantity:Math.max(0,Number(i.quantity||0)-(i.equipped?1:0))}].filter(c=>c.quantity>0)};
  const scale=[1,1.10,1.22,1.36,1.52,1.70,1.90,2.10,2.30,2.50];
  const tiers=(Array.isArray(i.upgrade_distribution)&&i.upgrade_distribution.length?i.upgrade_distribution:[{level:i.equipment_level||1,quantity:i.quantity}])
    .map(t=>({level:Number(t.level),quantity:Number(t.quantity),stars:Number(t.stars||1),kind:t.stars!=null?'star':'normal',stats:t.stats||null,currentStats:t.currentStats||null}))
    .filter(t=>t.quantity>0);
  const strength=t=>t.stats&&Number.isFinite(Number(t.stats.mult))?Number(t.stats.mult)*Number(t.stats.starMult||1):(scale[t.level-1]||1)*(1+.04*(t.stars-1));
  tiers.sort((a,b)=>{
    if(i.category==='shield'&&a.stats&&b.stats){
      return Number(b.stats.critResist||0)-Number(a.stats.critResist||0)||Number(b.stats.critGuard||0)-Number(a.stats.critGuard||0)||Number(b.stars>=3&&b.kind==='star')-Number(a.stars>=3&&a.kind==='star')||Number(a.kind==='star')-Number(b.kind==='star');
    }
    return strength(b)-strength(a)||Number(a.kind==='star')-Number(b.kind==='star');
  });
  const best=tiers[0];
  const card=(t,quantity)=>({...i,quantity,equipment_level:t.level,equipment_stars:t.stars,forged_level:t.kind==='star'?t.level:0,sourceKind:t.kind,
    equipment_current_stats:t.currentStats,equipment_stats:t.stats||(Number(i.equipment_stats?.level||i.equipment_level)===t.level&&Number(i.equipment_stats?.stars||1)===t.stars?i.equipment_stats:null)});
  const equipped=i.equipped&&best?[card(best,1)]:[];
  const available=tiers.map((t,n)=>card(t,t.quantity-(i.equipped&&n===0?1:0))).filter(t=>t.quantity>0);
  // Sale API is model-based and consumes basic/lowest normal tiers before forge.
  // Offer model sales only from the first tier that the API can actually consume.
  const saleOrder=[...available].sort((a,b)=>Number(a.sourceKind==='star')-Number(b.sourceKind==='star')||a.equipment_level-b.equipment_level);
  for(const copy of available) if(copy!==saleOrder[0]) copy.sellable_quantity=0;
  return {equipped,available};
}
function inventoryCard(i,options={}){
  const id=i.item_id;
  const eq=['weapon','armor','boots','helmet','shield'].includes(i.category);
  const equippedCopy=Boolean(options.equippedCopy);
  const qty=Math.max(0,Number(options.quantity??i.quantity??0));
  const sellQty=equippedCopy?0:Math.min(9999,qty,Math.max(0,Number(i.sellable_quantity||0)));
  const petPotion=id.startsWith('pocao_pet_');
  const energy=id==='energetico_pet';
  const box=String(id).includes('caixa_') || id==='lootbox_std' || i.category==='box';
  const usable=['consumable','potion'].includes(i.category) && !box;
  let actions='';

  const upgradeButton=label=>Number(i.equipment_level||1)<10?'<button class="btn" data-item-upgrade="'+esc(id)+'" data-source-level="'+num(i.equipment_level||1)+'" data-source-kind="'+esc(i.sourceKind||'normal')+'">'+label+'</button>':'<span class="tag good">Nível máximo</span>';
  if(equippedCopy){
    if(eq) actions=upgradeButton('⬆️ Melhorar');
  }else{
    if(eq){
      if(!i.equipped) actions+='<button class="btn primary" data-item-equip="'+esc(id)+'">Equipar</button>';
      actions+=upgradeButton('Melhorar');
    }else if(inventoryBucket(i)==='relics'){
      const info=ui.catalog?.relics?.[id];
      const active=ui.relicStatus?.active?.id===id;
      actions=info?(active?'<span class="tag good">✅ ATIVA</span>':'<button class="btn primary" data-relic-equip="'+esc(id)+'">⚜️ Ativar insígnia</button>'):'<span class="tag">🏅 Troféu de evento</span>';
    }else if(petPotion) actions='<button class="btn good" data-pet-heal="'+esc(id)+'">Curar pet</button>';
    else if(energy) actions='<button class="btn good" data-pet-energy>Energia pet</button>';
    else if(box) actions='<button class="btn good" data-box-open="'+esc(id)+'">Abrir 1</button>'+(qty>1?'<button class="btn" data-box-open-all="'+esc(id)+'" data-box-qty="'+qty+'">Abrir '+qty+'</button>':'');
    else if(usable) actions='<button class="btn good" data-item-use="'+esc(id)+'">Usar</button>';

    if(sellQty>0){
      actions+='<button class="btn" data-item-sell="'+esc(id)+'">💰 Vender 1</button>';
      if(sellQty>1){
        actions+='<button class="btn" data-item-sell-custom="'+esc(id)+'">Vender quantidade</button>';
        actions+='<button class="btn danger-soft" data-item-sell-all="'+esc(id)+'" data-item-sell-qty="'+sellQty+'">Vender '+(sellQty===qty?'todos ('+sellQty+')':sellQty)+'</button>';
      }
    }
  }

  const equippedTag=equippedCopy
    ? '<span class="tag good">🔒 EQUIPADO</span><span class="tag">PROTEGIDO DE VENDA</span>'
    : (eq?'<span class="tag">CÓPIA DISPONÍVEL</span>':'');
  return '<div class="card item-card '+rarityClass(i.rarity)+(equippedCopy?' equipped-item-card':'')+'">'+itemArtMarkup(i)+
    '<div class="tag-row">'+equippedTag+'<span class="tag '+esc(i.rarity)+'">'+esc(rarityLabel(i.rarity))+'</span><span class="tag">'+esc(categoryLabel(i.category))+'</span></div>'+
    '<h3>'+esc(itemDisplayName(i))+'</h3><p>x'+num(qty)+(eq&&i.equipment_level!=null?' • Lv.'+num(i.equipment_level):'')+(eq&&i.forged_level&&i.equipment_stars!=null?' • '+num(i.equipment_stars)+' ⭐':'')+'</p><p>'+(eq?'Atributos-base (Lv.1): ':'')+esc(itemDisplayDescription(i))+'</p>'+inventoryLeveledStatsMarkup(i,equippedCopy)+
    (!equippedCopy&&sellQty>0?'<div class="inventory-value"><span>Venda unitária</span><strong>'+money(i.sell_unit||0)+'</strong></div>':'')+
    (equippedCopy?'<div class="notice good inventory-lock-note">🔒 Esta cópia está equipada e não pode ser vendida pelo inventário.</div>':'')+
    (!equippedCopy&&eq&&Number(i.upgrade_refund)>0?'<small class="refund-note">Reembolso estimado ao vender as cópias livres: '+money(i.upgrade_refund)+'.</small>':'')+
    '<div class="item-actions">'+actions+(['weapon','armor','boots','helmet'].includes(i.category)?'<button type="button" class="btn" data-stone-item="'+esc(i.item_id)+'">💎 Encantamentos</button>':'')+'</div></div>';
}
async function loadEnchantQuote(itemId){
 if(!ui.token||ui.enchantBusy||ui.enchantLoading)return;
 const token=ui.token;
 ui.inventoryStoneItem=itemId;ui.enchantQuote=null;ui.enchantError='';ui.enchantLoading=true;render();
 try{
  const response=await api('/api/v1/me/enchantments?itemId='+encodeURIComponent(itemId));
  if(ui.token===token&&ui.inventoryStoneItem===itemId)ui.enchantQuote=response.data;
 }catch(e){if(ui.token===token&&ui.inventoryStoneItem===itemId)ui.enchantError=String(e.message||'Falha na prévia.');}
 finally{if(ui.token===token){ui.enchantLoading=false;render();}}
}
async function confirmEnchantOption(index){
 const q=ui.enchantQuote,o=q?.options?.[index];
 if(!o||q.itemId!==ui.inventoryStoneItem||ui.enchantBusy||ui.enchantLoading)return;
 if(!Number.isInteger(o.fee)||!Number.isInteger(o.stoneLevel)){toast('Atualize a prévia de encantamentos.');return;}
 if(!confirm('Aplicar '+o.stoneName+' Lv.'+o.stoneLevel+' em '+q.itemName+'?\nAtual: '+o.before+'\nDepois: '+o.after+'\n'+(o.replaceId?'A pedra '+o.replaceName+' Lv.'+o.replaceLevel+' retorna ao estoque.\n':'')+'Taxa: '+money(o.fee)))return;
 const token=ui.token;ui.enchantBusy=true;render();
 try{
  await doAction('stone.apply',{itemId:q.itemId,stoneId:o.stoneId,replaceId:o.replaceId,snapshot:o.snapshot,token:o.token,level:o.level,stars:o.stars,stoneLevel:o.stoneLevel,fee:o.fee},{success:'💎 Encantamento aplicado.'});
  if(ui.token===token){ui.enchantQuote=null;ui.enchantError='';}
 }catch(e){if(ui.token===token)toast('Confira o inventário. Para repetir a mesma confirmação, use a prévia atual; para uma nova aplicação, atualize a prévia.');}
 finally{if(ui.token===token){ui.enchantBusy=false;render();}}
}
function renderStoneUpgrades(){
  const rows=ui.data.appliedStoneUpgrades||[];
  const grouped=new Map();
  rows.forEach((r,i)=>{
    const key=String(r.itemId||r.itemName);
    if(!grouped.has(key))grouped.set(key,[]);
    grouped.get(key).push({r,i});
  });
  const equipment=(ui.data.inventory||[]).filter(x=>['weapon','armor','helmet','boots'].includes(x.category)&&Number(x.quantity)>0);
  for(const item of equipment){const key=String(item.item_id);if(!grouped.has(key))grouped.set(key,[]);}
  if(!grouped.has(ui.inventoryStoneItem)){ui.inventoryStoneItem='';ui.enchantQuote=null;}
  const query=String(ui.inventorySearch||'').trim().normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const norm=v=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const cash=Number(ui.data.profile?.cash);
  const cards=[...grouped.entries()].filter(([key])=>!ui.inventoryStoneItem||key===ui.inventoryStoneItem).map(([key,entries])=>{
    const matches=entries.filter(({r})=>!query||norm(r.itemName+' '+r.stoneName).includes(query));
    const item=equipment.find(x=>String(x.item_id)===key);
    const name=item?.name||entries[0]?.r.itemName||key;
    if(query&&!norm(name).includes(query)&&!matches.length)return '';
    return '<section class="stone-equipment"><div class="stone-equipment-head">'+(item?itemArtMarkup(item):'')+'<div><h4>'+esc(name)+'</h4><small>'+entries.length+'/3 slots ocupados</small></div></div><div class="tag-row">'+Array.from({length:Math.max(0,3-entries.length)},(_,i)=>'<span class="tag">Slot '+(entries.length+i+1)+' — Livre</span>').join('')+'</div><button type="button" class="btn primary" data-enchant-quote="'+esc(key)+'"'+(ui.enchantBusy||ui.enchantLoading?' disabled':'')+'>💎 Aplicar / trocar pedra</button>'+(ui.inventoryStoneItem===key?renderEnchantOptions():'')+'<div class="stone-grid">'+matches.map(({r,i})=>{
      const q=r.quote,short=Number.isFinite(cash)&&q&&cash<Number(q.cost);
      return '<article class="stone-card"><div class="stone-card-head"><strong>Slot '+(entries.findIndex(x=>x.i===i)+1)+' — '+esc(r.stoneName)+'</strong><span class="tag">Lv.'+num(r.level)+(q?' → '+num(q.next):' • Máx.')+'</span></div>'+
        '<div class="stone-stat"><div><small>Atual</small><strong>'+esc(r.label)+'</strong></div>'+(q?'<span aria-hidden="true">→</span><div><small>Após aprimorar</small><strong class="stone-next">'+esc(r.nextLabel)+'</strong></div>':'')+'</div>'+
        (q?'<div class="stone-chances"><span>Sucesso <strong>'+num(q.success)+'%</strong></span><span>Falha <strong>'+num(q.failure)+'%</strong></span><span>Quebra <strong>'+num(q.breakage)+'%</strong></span></div><div class="stone-footer"><strong>'+money(q.cost)+'</strong><button type="button" class="btn primary" data-stone-upgrade="'+i+'"'+(short?' disabled title="Saldo insuficiente"':ui.enchantBusy||ui.enchantLoading?' disabled':'')+'>'+(short?'Saldo insuficiente':'Aprimorar')+'</button></div>':'<small>Nível máximo atingido</small>')+'<div class="stone-footer"><strong>Retirada: '+money(r.removalFee)+'</strong><button type="button" class="btn" data-stone-remove="'+i+'"'+(!r.snapshot||!r.removalFee||ui.enchantBusy||ui.enchantLoading||(Number.isFinite(cash)&&cash<r.removalFee)?' disabled':'')+'>Remover pedra</button></div></article>';
    }).join('')+'</div></section>';
  }).filter(Boolean).join('');
  return '<section class="card section stone-panel"><div class="section-title"><h3>💎 Encantamentos</h3><small>'+rows.length+' pedra(s)</small></div><details class="stone-rules"><summary>Regras de aprimoramento</summary><p>Até Lv.10. Falha cobra somente dinheiro; quebra destrói a pedra. Remover ou substituir custa a taxa da pedra retirada e devolve a pedra com o mesmo nível. Pedras recuperadas acima de Lv.1 ficam no estoque de reaplicação, sem venda ou transferência. Comum: R$ 25.000; rara: R$ 100.000; épica: R$ 200.000; lendária: R$ 350.000. A substituição direta mantém as regras de raridade e família.</p></details>'+
    ((ui.data.recoveredStones||[]).length?'<div class="notice"><strong>Pedras recuperadas aprimoradas</strong><p>'+ui.data.recoveredStones.map(r=>esc(r.stoneName)+' Lv.'+num(r.level)+' ×'+num(r.quantity)).join('<br>')+'</p><small>Escolha um equipamento para reaplicar.</small></div>':'')+
    (grouped.size?'<label class="inventory-search-label" for="stone-equipment-select">Escolher equipamento (inclusive sem pedras)</label><select class="inventory-search" id="stone-equipment-select"'+(ui.enchantBusy||ui.enchantLoading?' disabled':'')+'><option value="">Todos os equipamentos</option>'+[...grouped.entries()].map(([key,entries])=>'<option value="'+esc(key)+'"'+(ui.inventoryStoneItem===key?' selected':'')+'>'+esc(equipment.find(x=>String(x.item_id)===key)?.name||entries[0]?.r.itemName||key)+' ('+entries.length+'/3)</option>').join('')+'</select>':'')+
    (cards||'<div class="empty">'+(grouped.size?'Nenhum equipamento corresponde ao filtro.':'Nenhum equipamento disponível.')+'</div>')+'</section>';
}
function renderEnchantOptions(){
 if(ui.enchantLoading)return '<div class="notice">Consultando pedras compatíveis...</div>';
 const q=ui.enchantQuote;
 if(ui.enchantError)return '<div class="notice">'+esc(ui.enchantError)+'</div>';
 if(!q||q.itemId!==ui.inventoryStoneItem)return '';
 return '<div class="card section"><h4>💎 Aplicar ou substituir pedra</h4><p>'+esc(q.itemName)+' • '+num(q.usedSlots)+'/3 slots • '+num(q.usedPercentage)+'/2 percentuais</p>'+
 (q.options.length?q.options.map((o,i)=>'<article class="stone-card"><div class="stone-card-head"><strong>'+esc(o.stoneName)+' Lv.'+num(o.stoneLevel)+'</strong><span class="tag">×'+num(o.quantity)+'</span></div><p>'+esc(o.label)+'</p><p>Atual: '+esc(o.before)+'</p><p>Após aplicar: '+esc(o.after)+'</p>'+
 (o.replaceId?'<div class="notice">↩️ Devolve '+esc(o.replaceName)+' Lv.'+num(o.replaceLevel)+' • Taxa: '+money(o.fee)+'.</div>':'<small>Ocupa um espaço livre • sem taxa.</small>')+
 '<button type="button" class="btn primary" data-enchant-apply="'+i+'"'+(ui.enchantBusy||!Number.isInteger(o.fee)||(Number.isFinite(Number(ui.data.profile?.cash))&&Number(ui.data.profile?.cash)<o.fee)?' disabled':'')+'>'+(o.replaceId?'Substituir':'Aplicar')+'</button></article>').join(''):'<div class="empty">Nenhuma pedra compatível disponível, ou os limites de slots impedem a aplicação. O equipamento permanece selecionável.</div>')+'</div>';
}
async function loadForgeOptions(){
  if(!ui.token||ui.forgeLoading)return;
  const token=ui.token;
  ui.forgeLoading=true;ui.forgeOptions=null;ui.forgeError='';
  if(ui.page==='inventory'&&ui.inventorySection==='forge')render();
  try{
    const r=await api('/api/v1/me/forge');
    if(ui.token===token)ui.forgeOptions=Array.isArray(r.data)?r.data:[];
  }catch(e){if(ui.token===token)ui.forgeError=String(e.message||'Falha na consulta.');}
  finally{if(ui.token===token){ui.forgeLoading=false;if(ui.page==='inventory'&&ui.inventorySection==='forge')render();}}
}
function renderForgeOptions(){
  if(ui.forgeLoading)return '<div class="card section">Consultando forja…</div>';
  const rows=ui.forgeOptions||[];
  const q=String(ui.inventorySearch||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
  const visible=rows.filter(r=>!q||String(r.name||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().includes(q));
  return '<section class="card section stone-panel"><div class="section-title"><h3>⚒️ Forja Estelar</h3><button type="button" class="btn" data-forge-refresh>Atualizar</button></div><p>Uma nova estrela exige a peça principal e a cópia doadora conforme as regras do equipamento. Encantamentos são preservados.</p>'+
   (ui.forgeError?'<div class="notice warn">'+esc(ui.forgeError)+'</div>':'')+
   (visible.length?'<div class="stone-grid">'+visible.map(r=>{
     const max=Number(r.stars)>=5;
     const detail=r.shieldForge?'Escudos comuns Lv.1: '+num(r.basicCopies)+'/'+num(r.requiredCopies)+' • doadores: '+num(r.shieldDonorCopies):
       'Cópias comuns Lv.10: '+num(r.level10_copies)+'/'+num(r.requiredCopies);
     return '<article class="stone-card"><div class="stone-card-head"><strong>'+esc(r.name)+'</strong><span class="tag">'+num(r.stars)+' ⭐</span></div>'+
      (max?'<div class="notice good">Evolução máxima</div>':'<small>'+esc(detail)+'</small>'+
       (r.stars>1?'<small>Peça estrelada Lv.'+num(r.forged_level)+'/10</small>':'')+
       (r.shieldForge?'<small>Custo: '+money(r.fee)+' • carteira: '+money(r.cash)+'</small>':r.shopStandard?'<small>Sem fragmentos adicionais</small>':'<small>'+esc(r.origin.materialName)+': '+num(r.materials)+'/'+num(r.needed)+'</small>')+
       '<small>Cópias livres: '+num(r.free)+'</small><button type="button" class="btn primary" data-forge-item="'+esc(r.item_id)+'"'+(!r.canForge||ui.forgeBusy?' disabled':'')+'>'+(r.canForge?'Forjar para '+num(Number(r.stars)+1)+' ⭐':'Requisitos pendentes')+'</button>')+'</article>';
   }).join('')+'</div>':'<div class="empty">'+(ui.forgeError?'Consulta indisponível. Atualize para tentar novamente.':'Nenhum equipamento encontrado.')+'</div>')+'</section>';
}
async function forgeFromInventory(id){
  if(ui.forgeBusy||!ui.token)return;
  const token=ui.token,r=(ui.forgeOptions||[]).find(x=>x.item_id===id);
  if(!r?.canForge||Number(r.stars)>=5)return;
  const cost=r.shieldForge?money(r.fee):r.shopStandard?'sem fragmentos':num(r.needed)+' '+r.origin.materialName;
  if(!confirm('Forjar '+r.name+' para '+(Number(r.stars)+1)+' estrelas? Custo: '+cost+'. '+(r.collab?'Sem cópia doadora.':'Consome uma cópia livre '+(r.shieldForge?'Lv.1':'Lv.10')+'.')+' A peça resultante volta ao Lv.1, mantendo os encantamentos.'))return;
  ui.forgeBusy=true;render();
  try{
    const response=await api('/api/v1/action/item.forge',{method:'POST',body:JSON.stringify({itemId:id,expectedStars:Number(r.stars)})});
    if(ui.token!==token)return;
    ui.lastResult=response.result;toast('Forja concluída!');await sync(true,true);
  }catch(e){if(ui.token===token)toast(e.message);}
  finally{if(ui.token===token){ui.forgeBusy=false;await loadForgeOptions();}}
}
function isFreeStoneId(id){
  return /^pedra_(forca|fortaleza|agilidade|precisao|furia|potencia|protecao|vitalidade)(?:_rara|_epica|_lendaria)?_alpha$/.test(String(id||''));
}
function freeStoneRows(){
  return (ui.data?.inventory||[]).filter(i=>ui.data?.rebootV2&&isFreeStoneId(i.item_id)&&i.sellable!==false&&inventorySaleLimit(i)>0);
}
function stoneSaleSelection(rows,draft){
  return rows.map(i=>({item:i,itemId:i.item_id,qty:Number(draft[i.item_id]||0)})).filter(x=>Number.isSafeInteger(x.qty)&&x.qty>0&&x.qty<=inventorySaleLimit(x.item));
}
function fillStoneSale(mode){
  const allowed={common:['common'],rare:['rare'],epic:['epic'],legendary:['legendary'],low:['common','rare'],nonlegendary:['common','rare','epic'],duplicates:['common','rare','epic']}[mode]||[];
  ui.stoneSaleDraft={};
  for(const i of freeStoneRows()){
    if(!allowed.includes(i.rarity))continue;
    const qty=mode==='duplicates'?Math.min(inventorySaleLimit(i),Math.max(0,Number(i.quantity)-1)):inventorySaleLimit(i);
    if(qty>0)ui.stoneSaleDraft[i.item_id]=qty;
  }
  render();
}
function renderFreeStoneSales(){
  const rows=freeStoneRows(),busy=ui.stoneSaleBusy?' disabled':'';
  const draft=ui.stoneSaleDraft||{},selected=stoneSaleSelection(rows,draft);
  const total=selected.reduce((n,x)=>n+x.qty*Number(x.item.sell_unit||0),0);
  const units=selected.reduce((n,x)=>n+x.qty,0);
  return '<section class="card section"><div class="section-title"><h3>💎 Pedras livres</h3><small>'+rows.length+' tipos</small></div><p>Escolha a quantidade de cada pedra. As aplicadas ficam em Encantamentos e não entram nesta venda.</p>'+
  '<div class="hero-actions">'+[['common','Comuns'],['rare','Raras'],['epic','Épicas'],['legendary','Lendárias'],['low','Comuns + raras'],['nonlegendary','Todas, exceto lendárias'],['duplicates','Repetidas não lendárias'],['clear','Limpar']].map(([key,label])=>'<button type="button" class="btn" data-stone-sale-fill="'+key+'"'+busy+'>'+label+'</button>').join('')+'</div>'+
  (rows.length?'<div class="list section">'+rows.map(i=>{const max=inventorySaleLimit(i);const raw=Number(draft[i.item_id]||0);const qty=Number.isSafeInteger(raw)&&raw>=0&&raw<=max?raw:0;return '<div class="list-row"><div><strong>'+esc(itemDisplayName(i))+'</strong><small>'+num(max)+' disponíveis • '+money(i.sell_unit||0)+' cada</small></div><label>Qtd. <input aria-label="Quantidade de '+esc(itemDisplayName(i))+'" style="width:5.5em" type="number" inputmode="numeric" min="0" max="'+max+'" step="1" value="'+qty+'" data-stone-sale-qty="'+esc(i.item_id)+'"'+busy+'></label></div>';}).join('')+'</div>':'<div class="empty">Nenhuma pedra livre disponível.</div>')+
  '<div class="hero-actions"><button type="button" class="btn primary" data-stone-sale-submit'+(ui.stoneSaleBusy||!units?' disabled':'')+'>Vender selecionadas ('+num(units)+') • '+money(total)+'</button></div></section>';
}
function updateStoneSaleSummary(){
 const selected=stoneSaleSelection(freeStoneRows(),ui.stoneSaleDraft),button=document.querySelector('[data-stone-sale-submit]');
 if(!button)return;
 const units=selected.reduce((n,x)=>n+x.qty,0),total=selected.reduce((n,x)=>n+x.qty*Number(x.item.sell_unit||0),0);
 button.disabled=ui.stoneSaleBusy||!units;
 button.textContent='Vender selecionadas ('+num(units)+') • '+money(total);
}
async function submitStoneSale(){
  if(ui.stoneSaleBusy)return;
  const rows=freeStoneRows(),selected=stoneSaleSelection(rows,ui.stoneSaleDraft);
  if(!selected.length)return toast('Selecione as quantidades que deseja vender.');
  const total=selected.reduce((n,x)=>n+x.qty*Number(x.item.sell_unit||0),0);
  const detail=selected.map(x=>x.qty+'× '+itemDisplayName(x.item)).join('\n');
  if(!confirm('Confirmar venda de pedras?\n'+detail+'\nTotal estimado: '+money(total)+(selected.some(x=>x.item.rarity==='legendary')?'\n⚠️ Inclui pedras lendárias.':'')+'\nPedras aplicadas não entram nesta venda.'))return;
  const token=ui.token;
  ui.stoneSaleBusy=true;render();
  try{
    const result=await doAction('item.sellBatch',{selections:selected.map(({itemId,qty})=>({itemId,qty}))},{quiet:true});
    if(ui.token===token){ui.stoneSaleDraft={};toast('💰 '+num(result.totalUnits)+' pedras vendidas • '+money(result.total));}
  }catch(err){if(ui.token===token){toast('Venda não concluída: '+err.message);await sync(true,true).catch(()=>null);}}
  finally{if(ui.token===token){ui.stoneSaleBusy=false;render();}}
}
function renderInventory(){
  const inv=ui.data.inventory||[];
  const query=String(ui.inventorySearch||'').trim().normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const groups=INVENTORY_GROUPS.filter(([key])=>key!=='freeStones'||ui.data?.rebootV2).map(([key,label])=>{
    const all=inv.filter(i=>inventoryBucket(i)===key&&(!query||String(i.name||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().includes(query)))
      .map(i=>({...i,equipped:Boolean(i.equipped||ui.relicStatus?.active?.id===i.item_id)}));
    const copies=all.map(inventoryEquipmentCopies);
    const equipped=copies.flatMap(c=>c.equipped);
    const available=copies.flatMap(c=>c.available);
    return {key,label,all,equipped,available};
  });
  const isEquipment=ui.inventorySection==='equipment';
  if(isEquipment&&!EQUIPMENT_GROUP_KEYS.has(ui.inventoryTab)) ui.inventoryTab='weapons';
  const isStones=ui.inventorySection==='stones';
  const isForge=ui.inventorySection==='forge';
  if(!isEquipment&&!isStones&&!isForge) ui.inventoryTab=ui.inventorySection;
  const selected=groups.find(g=>g.key===ui.inventoryTab)||groups[0];
  const totalTypes=inv.length;
  return '<div class="page-head"><div><h2>Inventário</h2><p>Escolha uma categoria. Equipados ficam visíveis, separados e protegidos contra venda.</p></div><div class="hero-actions">'+
    '<button class="btn" data-sell-duplicates>💰 Vender repetidos</button><span class="tag">'+totalTypes+' tipos</span></div></div>'+
    renderLuckyBoxEvent()+
    (ui.inventorySection==='relics'?'<div class="card section"><h3>⚜️ Insígnia equipada</h3><p>'+esc(ui.relicStatus?.active?.name||'Nenhuma ativa')+'</p>'+(ui.relicStatus?.active?'<p>'+esc(ui.relicStatus.active.effect||'')+'</p><button class="btn" data-relic-unequip>Desequipar insígnia</button>':'<p>Ative uma insígnia com efeito abaixo. Apenas uma pode ficar ativa por vez.</p>')+'</div>':'')+
    '<label class="inventory-search-label" for="inventory-search">Buscar item por nome</label><input id="inventory-search" class="inventory-search" type="search" placeholder="Buscar no inventário" value="'+esc(ui.inventorySearch||'')+'" autocomplete="off">'+
    '<div class="tabs inventory-tabs section" role="tablist" aria-label="Categorias do inventário">'+
      '<button type="button" role="tab" aria-selected="'+isEquipment+'" class="tab '+(isEquipment?'active':'')+'" data-inventory-section="equipment">⚔️ Equipamentos ('+groups.filter(g=>EQUIPMENT_GROUP_KEYS.has(g.key)).reduce((total,g)=>total+g.all.length,0)+')</button>'+
      '<button type="button" role="tab" aria-selected="'+isStones+'" class="tab '+(isStones?'active':'')+'" data-inventory-section="stones">💎 Encantamentos ('+(ui.data.appliedStoneUpgrades||[]).length+')</button>'+
      '<button type="button" role="tab" aria-selected="'+isForge+'" class="tab '+(isForge?'active':'')+'" data-inventory-section="forge">⚒️ Forja</button>'+
      groups.filter(g=>!EQUIPMENT_GROUP_KEYS.has(g.key)).map(g=>'<button type="button" role="tab" aria-selected="'+(ui.inventorySection===g.key)+'" class="tab '+(ui.inventorySection===g.key?'active':'')+'" data-inventory-section="'+g.key+'">'+g.label+' ('+g.all.length+')</button>').join('')+'</div>'+
    (isEquipment?equipmentPanel()+'<div class="tabs equipment-tabs" role="tablist" aria-label="Tipos de equipamentos">'+
      groups.filter(g=>EQUIPMENT_GROUP_KEYS.has(g.key)).map(g=>'<button type="button" role="tab" aria-selected="'+(g.key===ui.inventoryTab)+'" class="tab '+(g.key===ui.inventoryTab?'active':'')+'" data-inventory-tab="'+g.key+'">'+g.label+' ('+g.all.length+')</button>').join('')+'</div>':'')+
    (isStones?renderStoneUpgrades():isForge?renderForgeOptions():ui.inventorySection==='freeStones'?renderFreeStoneSales():('<div class="section inventory-group">'+
      '<div class="section-title"><h3>'+selected.label+'</h3><small>'+selected.all.length+' tipo(s)</small></div>'+
      (selected.equipped.length?
        '<div class="inventory-subsection inventory-equipped-section"><div class="section-title"><h4>🔒 Equipados nesta categoria</h4><small>Protegidos contra venda</small></div><div class="grid cards">'+
        selected.equipped.map(i=>inventoryCard(i,{equippedCopy:true,quantity:1})).join('')+'</div></div>':'')+
      '<div class="inventory-subsection"><div class="section-title"><h4>📦 Disponíveis</h4><small>'+selected.available.length+' tipo(s)</small></div>'+
      (selected.available.length?'<div class="grid cards">'+selected.available.map(i=>inventoryCard(i,{quantity:i.quantity})).join('')+'</div>':'<div class="empty">Nenhuma cópia disponível para venda/uso nesta categoria.</div>')+
      '</div></div>'))+
    resultPanel();
}

function shopCategoryLabel(cat){
  return ({weapons:'⚔️ Armas',armors:'🛡️ Armaduras',boots:'🥾 Botas',helmets:'🪖 Elmos',shields:'🛡️ Escudos',consumables:'🧪 Consumíveis',pets:'🐾 Itens de Pet',boxes:'🎁 Caixas',raid:'🔑 Chaves e Raid',materials:'🧩 Materiais',special:'✨ Especiais',other:'📦 Outros'}[cat]||'📦 Outros');
}
function shopCard(i){
  const eq=i.equipment||{};
  const bonus=[];
  if(Number(eq.attack||eq.atk)>0) bonus.push('+'+num(eq.attack||eq.atk)+' ATK');
  if(Number(eq.defense||eq.def)>0) bonus.push('+'+num(eq.defense||eq.def)+' DEF');
  if(Number(eq.speed||eq.spd)>0) bonus.push('+'+num(eq.speed||eq.spd)+' SPD');
  if(Number(eq.crit)>0) bonus.push('+'+num(Number(eq.crit)<=1?Number(eq.crit)*100:eq.crit)+'% CRIT');
  return '<div class="card item-card '+rarityClass(i.rarity)+'">'+itemArtMarkup(i)+'<div class="tag-row"><span class="tag">'+esc(rarityLabel(i.rarity))+'</span><span class="tag">'+esc(categoryLabel(i.category))+'</span></div><h3>'+esc(itemDisplayName(i))+'</h3><p>'+esc(itemDisplayDescription(i))+'</p>'+
    (bonus.length?'<p class="item-bonus">'+bonus.join(' • ')+'</p>':'')+
    '<strong>'+money(i.price)+'</strong><div class="item-actions"><button class="btn primary" data-shop-buy="'+esc(i.id)+'" data-shop-price="'+Number(i.price||0)+'">Comprar 1</button><button class="btn" data-shop-buy-qty="'+esc(i.id)+'" data-shop-price="'+Number(i.price||0)+'">Comprar quantidade</button></div></div>';
}

function renderShop(){
  const items=(ui.catalog&&ui.catalog.shop)||[];
  const groups=[];
  for(const i of items){
    const key=inventoryBucket({...i,item_id:i.id});
    let g=groups.find(x=>x.key===key);
    if(!g){g={key,items:[]};groups.push(g)}
    g.items.push(i);
  }
  return '<div class="page-head"><div><h2>Loja Alpha</h2><p>Itens, preços e atributos vêm do mesmo catálogo usado pelo bot.</p></div><span class="tag good">'+money(ui.data.profile&&ui.data.profile.cash)+'</span></div>'+
    (groups.length?groups.map(g=>'<div class="section shop-section"><div class="section-title"><h3>'+esc(shopCategoryLabel(g.key))+'</h3><small>'+g.items.length+' item(ns)</small></div><div class="grid cards">'+g.items.map(shopCard).join('')+'</div></div>').join(''):'<div class="empty">Loja sem itens disponíveis.</div>');
}

async function loadRelics(){
  if(!ui.token)return null;
  try{
    const response=await api('/api/v1/me/relics');
    ui.relicStatus=response.data||null;
    return ui.relicStatus;
  }catch(err){
    console.warn('[Relíquias Web] consulta falhou',err?.message||err);
    return null;
  }
}
async function loadContracts(){
  if(ui.contractLoading) return;
  ui.contractLoading=true;
  try{
    const result=await api('/api/v1/me/contracts');
    ui.contractData=result.data;
  }catch(err){ui.contractData={error:err.message}}
  finally{ui.contractLoading=false}
}
function renderContracts(){
  const d=ui.contractData;
  if(!d) return '<div class="notice">Carregando contratos…</div>';
  if(d.error) return '<div class="notice warn">'+esc(d.error)+'</div>';
  const active=d.active||null;
  const left=Math.max(0,Math.ceil((Number(d.nextAt||Date.now())-Date.now())/1000));
  const mins=Math.ceil(left/60);
  return '<div class="page-head"><div><h2>📜 Contratos Alpha</h2><p>Mesmo quadro do WhatsApp. Renova a cada 4 horas e permite apenas um contrato por ciclo.</p></div><span class="tag">⏳ Renova em '+num(mins)+' min</span></div>'+
    (active?'<div class="section card"><div class="section-title"><h3>📌 Contrato ativo</h3><span class="tag '+(active.claimed?'':'good')+'">'+(active.claimed?'RESGATADO':'EM ANDAMENTO')+'</span></div>'+
      '<h3>'+esc((d.contracts||[]).find(c=>c.id===active.contract_id)?.title||titleCase(active.contract_id||'Contrato'))+'</h3>'+
      '<p>Progresso: <strong>'+num(active.progress)+'/'+num(active.target)+'</strong></p>'+
      '<p>Recompensa: '+money(active.reward_cash||0)+' • +'+num(active.reward_xp||0)+' XP'+(active.reward_item?' • 🎁 '+esc(levelRewardItemLabel(active.reward_item)):'')+'</p>'+
      (!active.claimed&&Number(active.progress)>=Number(active.target)?'<button class="btn good" data-contract-claim>🎁 Resgatar contrato</button>':'')+
    '</div>':'')+
    '<div class="section grid cards">'+(d.contracts||[]).map(c=>{
      const locked=Number(d.level||1)<Number(c.level||1);
      const selected=active&&active.contract_id===c.id;
      const unavailable=Boolean(active&&!selected);
      return '<div class="card contract-card '+(selected?'selected':'')+'"><div class="tag-row"><span class="tag">#'+num(c.number)+'</span><span class="tag">Nível '+num(c.level)+'</span>'+(selected?'<span class="tag good">ACEITO</span>':'')+'</div>'+
        '<h3>📜 '+esc(c.title)+'</h3><p>'+esc(c.description)+'</p>'+
        '<p>🎯 Meta: '+num(c.target)+'</p>'+
        '<p>🎁 '+money(c.cash)+' • +'+num(c.xp)+' XP'+(c.item?' • '+esc(levelRewardItemLabel(c.item)):'')+'</p>'+
        (locked?'<p>🔒 Requer nível '+num(c.level)+'</p>':unavailable?'<p>🔒 Você já escolheu outro contrato neste ciclo.</p>':'')+
        (!locked&&!unavailable&&!selected?'<button class="btn primary" data-contract-accept="'+num(c.number)+'">Aceitar contrato</button>':'')+
      '</div>';
    }).join('')+'</div>';
}
function raidState(level){
  const group=currentGroup();
  return group&&Array.isArray(group.raids)?group.raids.find(x=>Number(x.level)===Number(level)):null;
}
function renderRaids(){
  const group=currentGroup();
  if(!group) return '<div class="notice warn">Esta sessão foi vinculada no privado. Para compartilhar Raid com o WhatsApp, mande <b>!web</b> no grupo e conecte novamente.</div>';
  const raids=((ui.catalog&&ui.catalog.raids)||[]).slice().sort((a,b)=>Number(a.level)-Number(b.level));
  return '<div class="page-head"><div><h2>Raids do grupo</h2><p>As salas abaixo são as mesmas gravadas em trevo_games pelo WhatsApp.</p></div><span class="tag good">GRUPO VINCULADO</span></div>'+
    '<div class="raid-list">'+raids.map(r=>{
      const s=raidState(r.level);
      const hp=s?Number(s.hp||0):Number(r.hp||0), max=s?Number(s.maxHp||s.max_hp||r.hp):Number(r.hp||1);
      const players=Object.values((s&&s.players)||{});
      const myJid=ui.data&&ui.data.identity&&ui.data.identity.jid;
      const meJoined=players.some(p=>p&&p.jid===myJid);
      const isHost=Boolean(s&&s.host===myJid);
      let quickAction='',detailActions='';
      if(!s) quickAction='<button class="btn primary" data-raid-create="'+r.level+'">Abrir Raid</button>';
      else if(s.status==='lobby'){
        quickAction=meJoined?'':'<button class="btn primary" data-raid-join="'+r.level+'">Entrar</button>';
        detailActions=isHost?'<button class="btn good" data-raid-start="'+r.level+'">Iniciar</button><button class="btn danger" data-raid-cancel="'+r.level+'">Cancelar</button>':'';
      }else if(s.status==='active'){
        quickAction=meJoined?'':'<button class="btn primary" data-raid-join="'+r.level+'">Entrar agora</button>';
        detailActions='<button class="btn good" data-raid-auto="'+r.level+'">⚡ AUTO SERVIDOR</button><button class="btn" data-raid-round="'+r.level+'">Rodada manual</button>';
      }
      const ranked=players.slice().sort((a,z)=>Number(z.damage||0)-Number(a.damage||0));
      const totalDamage=ranked.reduce((sum,p)=>sum+Number(p.damage||0),0);
      const party=ranked.length?'<div class="raid-party"><div class="section-title"><h4>Equipe / dano</h4><small>'+num(totalDamage)+' total</small></div><div class="list compact">'+ranked.map((p,i)=>'<div class="list-row"><div><strong>#'+(i+1)+' '+esc(p.name||'Jogador')+'</strong><small>'+(p.alive===false?'💀 CAÍDO':'❤️ '+num(p.hp||0)+' HP')+(p.pet&&p.pet.name?' • 🐾 '+esc(p.pet.name):'')+(ui.data?.rebootV2&&Number(p.alliedProtection||0)>0?' • Proteção '+num(p.alliedProtection):'')+(ui.data?.rebootV2&&Number(p.curseTeamDamage||0)>0?' • Maldição +'+num(p.curseTeamDamage):'')+'</small></div><strong>'+num(p.damage||0)+'</strong></div>').join('')+'</div></div>':'';
      const timeLeft=s&&Number(s.expiresAt||0)>Date.now()?Math.ceil((Number(s.expiresAt)-Date.now())/60000):null;
      const autoExpanded=Boolean(s&&(s.status==='active'||(s.status==='lobby'&&(meJoined||isHost))));
      const expanded=autoExpanded||Number(ui.selectedRaidLevel)===Number(r.level);
      const toggle=autoExpanded?'':'<button class="btn" data-raid-select="'+r.level+'" aria-expanded="'+expanded+'">'+(expanded?'Ocultar detalhes':'Ver detalhes')+'</button>';
      const details=expanded?'<div class="raid-details">'+raidArenaMarkup(r,s)+
        '<p>❤️ '+num(hp)+'/'+num(max)+' HP • ⚔️ '+num(r.atk)+' ATK • '+num(r.durationMinutes)+' min</p><div class="progress raid-progress"><span style="width:'+pct(hp/max*100)+'%"></span></div>'+
        party+(detailActions?'<div class="raid-actions">'+detailActions+'</div>':'')+'</div>':'';
      return '<div class="card raid-card'+(expanded?' expanded':'')+'"><div class="raid-summary"><div class="raid-thumb">'+artSprite(raidSpriteKey(r.level,r.name),'raid-thumb-art',r.name)+'</div><div class="raid-summary-body">'+
        '<div class="tag-row"><span class="tag">LV.'+num(r.level)+'</span><span class="tag '+(s?'good':'')+'">'+(s?esc(raidStatusLabel(s.status)).toUpperCase():'DISPONÍVEL')+'</span>'+(timeLeft!=null?'<span class="tag">⏳ '+timeLeft+' min</span>':'')+'</div><h3>'+esc(r.name)+'</h3>'+
        '<div class="raid-metrics"><span>❤️ '+num(hp)+'/'+num(max)+'</span><span>⚔️ '+num(r.atk)+' ATK</span><span>🔑 '+money(r.keyPrice)+'</span><span>👥 '+players.length+'/5</span></div>'+
        (ui.data?.rebootV2&&Number(r.level)===70?'<p>Exige 3 jogadores Lv.90+ e contribuição efetiva. RaidLote indisponível neste nível.</p>':'')+
        '<div class="raid-actions">'+quickAction+toggle+'</div></div></div>'+details+'</div>';
    }).join('')+'</div>';
}

function bossChoices(){
  const g=currentGroup();if(!g)return [];
  const choices=[];
  if(g.bossEvent&&Number(g.bossEvent.hp)>0&&g.bossEvent.active!==false&&(!g.bossEvent.endsAt||Number(g.bossEvent.endsAt)>Date.now()))choices.push({...g.bossEvent,event:true,target:'event'});
  if(g.boss&&Number(g.boss.hp)>0&&(!ui.data?.rebootV2||g.boss.mode!=='completed')&&(!choices.length||!ui.data?.rebootV2||g.boss.mode==='weekly'))choices.push({...g.boss,target:g.boss.mode==='weekly'?'weekly':'common'});
  return choices;
}
function activeBoss(){const choices=bossChoices();return choices.find(b=>b.target===ui.bossTarget)||choices[0]||null;}
function renderBoss(){
  const g=currentGroup();
  if(!g) return '<div class="notice warn">Vincule pelo <b>!web</b> dentro do grupo para usar o Boss compartilhado.</div>';
  const b=activeBoss();
  if(!b) return '<div class="page-head"><div><h2>Boss do grupo</h2><p>Nenhum Boss ativo neste momento.</p></div></div><div class="card boss-idle-card boss-idle-compact"><div class="boss-idle-art">'+artSprite('boss-common','boss-showcase-art','Boss comum')+'</div><div><h3>Boss disponível</h3><p>O grupo pode iniciar uma nova batalha.</p><button class="btn primary" data-boss-start>Iniciar Boss</button></div></div>';
  const choices=bossChoices();
  const chooser=ui.data?.rebootV2&&choices.length>1?'<div class="event-tabs" aria-label="Escolher Boss">'+choices.map(x=>'<button class="btn '+(x.target===b.target?'primary':'')+'" data-boss-target="'+x.target+'" aria-pressed="'+String(x.target===b.target)+'">'+esc(x.name)+' • '+num(x.hp)+' HP</button>').join('')+'</div>':'';
  const hp=Number(b.hp||0), max=Number(b.maxHp||1);
  const participants=Object.values(b.participants||{}).sort((a,z)=>Number(z.damage||0)-Number(a.damage||0));
  const totalDamage=participants.reduce((s,p)=>s+Number(p.damage||0),0);
  const ranking=participants.length?'<div class="boss-ranking"><div class="section-title"><h3>Ranking de dano</h3><small>'+participants.length+' participante(s)</small></div><div class="list">'+participants.slice(0,10).map((p,i)=>'<div class="list-row"><div><strong>#'+(i+1)+' '+esc(p.name||'Jogador')+'</strong><small>'+num(p.attacks||0)+' ataques'+(p.petHealing?' • 🧪 '+num(p.petHealing)+' cura pet':'')+'</small></div><strong>'+num(p.damage||0)+' dano</strong></div>').join('')+'</div></div>':'<div class="empty section">Ainda não houve ataques neste Boss.</div>';
  return '<div class="page-head"><div><h2>'+esc(b.name||'Boss')+'</h2><p>'+esc(bossModeLabel(b.mode||'common'))+' • mesma sessão do WhatsApp</p></div><span class="tag good">ATIVO</span></div>'+
    chooser+'<div class="card">'+combatArenaMarkup(b.name||'Boss','boss',null,b.mode)+
    '<div class="boss-hp-line"><span>HP do Boss</span><strong>'+num(hp)+'/'+num(max)+'</strong></div><div class="progress boss-progress"><span style="width:'+pct(hp/max*100)+'%"></span></div>'+
    '<div class="grid stats section">'+statCard('DANO TOTAL',num(totalDamage),'grupo')+statCard('PARTICIPANTES',num(participants.length),'jogadores')+'</div>'+
    '<div class="hero-actions"><button class="btn primary" data-boss-attack>⚔️ Atacar</button><button class="btn good" data-boss-auto>'+(ui.bossTimer?'⏸ AUTO ON':'▶ AUTO OFF')+'</button></div>'+ranking+'</div>';
}


function roster(){
  return (currentGroup()&&currentGroup().roster)||[];
}
function resultMetric(label,value,kind='text'){
  const shown=kind==='money'?money(value):kind==='num'?num(value):esc(value);
  return '<div class="result-metric"><small>'+esc(label)+'</small><strong>'+shown+'</strong></div>';
}
function prettyResult(value){
  if(value==null) return '<div class="empty">Sem detalhes adicionais.</div>';
  if(value.staleHp) return '<div class="notice warn">O HP mudou. Nenhum duelo foi iniciado e nenhuma recarga foi consumida. Confira os valores atualizados. Se quiser continuar mesmo com mudanças de HP, selecione DUELAR COM HP ATUAL.</div>';
  if(typeof value!=='object') return '<div class="result-message">'+esc(value)+'</div>';
  if(value.ok===false&&Number(value.remaining)>0){
    return '<div class="result-message cooldown-result">⏳ Ação em recarga. Tente novamente em <strong>'+esc(formatRemaining(value.remaining))+'</strong>.</div>';
  }
  if(value.cooldown&&Number(value.remainingMs)>0){
    return '<div class="result-message cooldown-result">⏳ Combate em recarga. Aguarde <strong>'+esc(formatRemaining(Number(value.remainingMs)/1000))+'</strong>.</div>';
  }
  if(value.petName&&value.healed!=null&&value.hp!=null&&value.maxHp!=null){
    return '<div class="result-message heal-result">❤️ <strong>'+esc(value.petName)+'</strong> recuperou <strong>'+num(value.healed)+' HP</strong>.</div>'+
      '<div class="result-metrics section">'+
        resultMetric('HP atual',num(value.hp)+'/'+num(value.maxHp))+
        resultMetric('Poção',value.name||'Poção de pet')+
        resultMetric('Restantes',num(value.remaining||0),'num')+
      '</div>';
  }
  if(value.healed!=null&&value.hp!=null&&value.maxHp!=null&&value.name&&!value.petName){
    return '<div class="result-message heal-result">❤️ Você recuperou <strong>'+num(value.healed)+' HP</strong>.</div>'+
      '<div class="result-metrics section">'+
        resultMetric('HP atual',num(value.hp)+'/'+num(value.maxHp))+
        resultMetric('Poção',value.name||'Poção')+
        resultMetric('Restantes',num(value.remaining||0),'num')+
      '</div>';
  }
  const metrics=[];
  const moneyKeys=[['totalCash','Recebido'],['bonusCash','Bônus'],['amount','Valor'],['cash','Dinheiro'],['reward','Recompensa'],['payout','Pagamento'],['profit','Lucro'],['fee','Taxa'],['tax','TAXADE'],['gross','Bruto'],['netTotal','Líquido'],['grossTotal','Bruto total'],['taxTotal','TAXADE total'],['pot','Prêmio']];
  for(const [key,label] of moneyKeys) if(value[key]!=null && Number.isFinite(Number(value[key]))) metrics.push(resultMetric(label,value[key],'money'));
  const numKeys=[['streak','Sequência'],['exp','EXP'],['xp','XP'],['xpGain','XP carreira'],['damage','Dano'],['bossDamage','Dano recebido'],['attempts','Tentativas'],['level','Nível'],['totalShifts','Turnos']];
  for(const [key,label] of numKeys) if(value[key]!=null && (typeof value[key]==='number'||typeof value[key]==='string')) metrics.push(resultMetric(label,value[key],'num'));
  if(value.won===true) metrics.push(resultMetric('Resultado','🏆 Vitória'));
  else if(value.won===false && value.lost===true) metrics.push(resultMetric('Resultado','💀 Derrota'));
  else if(value.correct===true) metrics.push(resultMetric('Resultado','✅ Correto'));
  else if(value.correct===false) metrics.push(resultMetric('Resultado','❌ Incorreto'));
  if(value.result && typeof value.result!=='object') metrics.push(resultMetric('Resultado',titleCase(value.result)));
  if(value.monster) metrics.push(resultMetric('Inimigo',value.monster));
  if(value.rank) metrics.push(resultMetric('Cargo',typeof value.rank==='object'?(value.rank.name||'Novo cargo'):value.rank));
  let details='';
  if(Array.isArray(value.rewards)&&value.rewards.length){
    details+='<div class="result-rewards"><h4>🎁 Recompensas</h4>'+value.rewards.map(r=>'<div class="reward-chip">'+esc(r.name||r.itemId||r.id||'Item')+(r.qty?' ×'+num(r.qty):'')+'</div>').join('')+'</div>';
  }
  if(Array.isArray(value.results)&&value.results.length){
    details+='<div class="result-rewards"><h4>📋 Detalhes</h4>'+value.results.map(r=>'<div class="reward-chip">'+esc(r.label||r.name||r.result||'Ação')+(r.amount!=null?' • '+money(r.amount):'')+(r.cooldown&&Number(r.remaining)>0?' • ⏳ '+esc(formatRemaining(r.remaining)):'')+(r.error?' • '+esc(r.error):'')+'</div>').join('')+'</div>';
  }
  const combat=renderCombatResult(value);
  if(combat) return combat+(metrics.length?'<div class="result-metrics section">'+metrics.join('')+'</div>':'')+details;
  if(metrics.length||details) return (metrics.length?'<div class="result-metrics">'+metrics.join('')+'</div>':'')+details;
  if(Array.isArray(value.details)&&value.details.length){
    return '<div class="result-rewards"><h4>📋 Resumo das operações</h4>'+value.details.map(entry=>{
      const car=entry.car&&entry.car.name||entry.vehicle&&entry.vehicle.name||'';
      const driver=entry.driver&&entry.driver.name||'';
      const title=entry.name||car||entry.label||'Operação concluída';
      return '<div class="reward-chip"><strong>'+esc(title)+'</strong>'+(driver?' • 👨‍✈️ '+esc(driver):'')+(Number.isFinite(Number(entry.amount))?' • 💰 '+money(entry.amount):'')+'</div>';
    }).join('')+'</div>';
  }
  return '<div class="result-message">✅ Operação processada. Os dados da sua conta foram atualizados.</div>';
}
function renderPvpDuelOpening(p,marker){
  if(!p) return '';
  const hero=p.heroId?' • 🌈 '+esc(String(p.heroId).replace(/^pecado_/,'').replaceAll('_',' '))+' • Maestria '+num(p.heroMasteryStage||1)+'/5':'';
  const shield=p.shieldName?' • 🛡️ '+esc(p.shieldName)+' (-'+num(Number(p.shieldCritResist||0)*100)+' p.p. CRIT)':'';
  const vital=Number(p.vitalHpRate||0)>0?' • 🧬 HP Vital +'+num(Number(p.vitalHpRate)*100)+'%':'';
  const pet=p.petName?' • 🐾 '+esc(p.petName):'';
  return '<div class="combat-fighter-opening"><strong>'+marker+' '+esc(p.name||'Jogador')+hero+'</strong>'+
    '<span>❤️ '+num(p.hp)+'/'+num(p.maxHp)+' • ⚔️ '+num(p.atk)+' • 🛡️ '+num(p.def)+' • 🎯 '+num(Number(p.crit||0)*100)+'% CRIT'+shield+vital+pet+'</span></div>';
}
function renderCombatResult(value){
  if(!value||typeof value!=='object') return '';
  if(Array.isArray(value.log)&&value.winner&&value.loser){
    const attacks=value.log.filter(x=>x&&!x.petHeal&&!x.classHeal);
    const crits=attacks.filter(x=>x.crit).length;
    const total=attacks.reduce((sum,x)=>sum+Math.max(0,Number(x.actualDamage??x.dmg)||0),0);
    let previousRound=0;
    const timeline=value.log.map(x=>{
      if(!x)return '';
      const round=Math.max(1,Number(x.round)||1);
      const heading=round!==previousRound?'<div class="combat-round">🔹 Rodada '+num(round)+'</div>':'';
      previousRound=round;
      const person=esc(x.from||'Jogador'),target=esc(x.to||'Alvo');
      let label='',detail='';
      if(x.petHeal){
        label=(x.vitalPulse?'💚 Coração Eterno de ':'💚 Pet de ')+person;
        detail='+'+num(x.heal||0)+' HP • ❤️ '+num(x.hp);
      }else if(x.classHeal){
        label='⚜️ Cura de '+person;
        detail='+'+num(x.heal||0)+' HP • ❤️ '+num(x.hp);
      }else if(x.dodged){
        label='🌀 '+target+' esquivou de '+person+(x.dodgeSource==='equipment'?' (equipamento)':x.dodgeSource==='pet'?' (pet)':'');
        detail='❤️ '+num(x.hp);
      }else{
        label=(x.crit?'💥 CRÍTICO • ':'⚔️ ')+person+' → '+target;
        detail=num(Math.max(0,Number(x.actualDamage??x.dmg)||0))+' dano efetivo'+
          ((x.actualDamage!=null&&Number(x.actualDamage)!==Number(x.dmg))?' (golpe '+num(x.dmg)+')':'')+
          ' • ❤️ '+num(x.hp);
      }
      const skills=Array.isArray(x.classTechniques)&&x.classTechniques.length?x.classTechniques:x.classTechnique?[x.classTechnique]:[];
      const skillEffects=(Number(x.classSkillBonusPct)>0&&!x.dodged?' • +'+num(Number(x.classSkillBonusPct)*100)+'% bônus da técnica':'')+
        (Number(x.classShieldCreated)>0?' • +'+num(x.classShieldCreated)+' de escudo criado':'')+(x.dodged?' • golpe esquivado':'');
      const technique=(x.heroTechnique?'<small>✨ '+esc(x.heroTechnique)+'</small>':'')+
        (skills.length?'<small>⚜️ '+esc(skills.join(' / '))+skillEffects+'</small>':'');
      const fatigue=Number(x.fatigueDamage)>0?'<small>🔥 Fadiga: +'+num(x.fatigueDamage)+' dano inevitável</small>':'';
      const defense=x.defenseTechnique?'<small>🛡️ '+esc(x.defenseTechnique)+(Number(x.defenseBlocked)>0?' • '+num(x.defenseBlocked)+' bloqueado no golpe (total)':'')+(Number(x.shieldAbsorbed)>0?' • escudo absorveu '+num(x.shieldAbsorbed):'')+'</small>':'';
      return heading+'<div class="combat-hit '+(x.crit?'critical':'')+'"><span>'+label+
        (technique||defense||fatigue?'<span class="combat-techniques">'+technique+defense+fatigue+'</span>':'')+
        '</span><strong>'+detail+'</strong></div>';
    }).join('');
    const opening=value.opening?
      '<div class="combat-fighters-opening">'+renderPvpDuelOpening(value.opening.attacker,'🟢')+
       renderPvpDuelOpening(value.opening.defender,'🔴')+'</div>':'';
    return '<div class="combat-result">'+
      '<div class="combat-result-head"><div><small>VENCEDOR</small><strong>🏆 '+esc(value.winner.name||'Jogador')+'</strong></div><div><small>RECOMPENSA</small><strong>'+money(value.reward||0)+'</strong></div></div>'+
      opening+
      '<div class="result-metrics">'+resultMetric('Golpes',attacks.length,'num')+resultMetric('Críticos',crits,'num')+
       resultMetric('Dano efetivo',total,'num')+resultMetric('Rodadas',value.roundCount||0,'num')+'</div>'+
      (value.final?.noRoundLimit?'<p class="muted">Sem limite de rodadas • sem poções durante o duelo</p>':'')+
      (value.final?.attackerMaxHp!=null?'<p>❤️ HP salvo: '+esc(value.opening?.attacker?.name||'Atacante')+' '+num(value.final.attackerHp)+'/'+num(value.final.attackerMaxHp)+' • '+esc(value.opening?.defender?.name||'Defensor')+' '+num(value.final.defenderHp)+'/'+num(value.final.defenderMaxHp)+'</p>':'')+
      '<div class="combat-history-label">📜 Histórico completo do combate'+
        (value.decidedByLimit?' • ⚖️ Vitória por HP após limite de rodadas':'')+'</div>'+
      '<div class="combat-log" role="region" tabindex="0" aria-label="Histórico completo do duelo">'+timeline+'</div>'+
    '</div>';
  }
  if(value.winner&&value.loser&&value.rounds!=null&&value.winner.species){
    return '<div class="combat-result"><div class="combat-result-head"><div><small>VENCEDOR PET</small><strong>🐾 '+esc(value.winner.name||value.winner.species)+'</strong></div><div><small>RODADAS</small><strong>'+num(value.rounds)+'</strong></div></div>'+
      '<div class="result-metrics">'+resultMetric('Vencedor','Lv.'+num(value.winner.level))+resultMetric('HP restante',num(value.winner.hp)+'/'+num(value.winner.max_hp))+'</div></div>';
  }
  return '';
}

function resultPanel(){
  if(ui.lastResult==null) return '';
  return '<div class="section card result-card"><div class="section-title"><h3>✅ Última ação</h3></div>'+prettyResult(ui.lastResult)+'</div>';
}

function characterForClass(id){
  return CHARACTER_ART.find(x=>x.id===String(id||''))||CHARACTER_ART[0];
}

// Em Duelos, usar o recorte CSS da célula da folha (2x2) em vez de SVG.
// SVG <image> pode vazar a célula vizinha em alguns WebViews Android.
function duelClassPortrait(ch){
  const crop=CLASS_PORTRAITS[ch?.sprite];
  if(!crop)return '';
  const sheet=CLASS_ART_SHEETS[crop[0]];
  const x=crop[1]===0?0:100;
  const y=crop[2]===0?0:100;
  return '<div class="duel-class-portrait" role="img" aria-label="'+esc(ch.name)+
    '" style="background-image:url(\''+esc(sheet)+'\');background-position:'+x+'% '+y+'%"></div>';
}
function duelFighterPortrait(ch){
  return ch?.isHero?characterVisual(ch,'duel-hero-portrait'):duelClassPortrait(ch);
}

function renderDuelArena(members){
  if(!members.length) return '<div class="card duel-arena-card"><div class="empty">Nenhum adversário recente disponível para duelo.</div></div>';
  const target=members.find(x=>x.jid===ui.duelTarget)||members[0];
  ui.duelTarget=target.jid;
  const me=(ui.data&&ui.data.profile)||{};
  const myCombat=profile();
  const hero=activePlayableHero();
  const mine=hero&&COLLAB_PET_SPRITES[hero.id]?{id:hero.id,name:hero.name,isHero:true}:selectedCharacter();
  const enemy=characterForClass(target.class_id);
  const myHp=Number(myCombat.effective_hp??myCombat.hp??0),myMax=Math.max(1,Number(myCombat.effective_max_hp??myCombat.max_hp??1));
  const enemyHp=Number(target.effective_hp??target.hp??0),enemyMax=Math.max(1,Number(target.effective_max_hp??target.max_hp??1));
  const last=ui.lastResult&&ui.lastResult.targetJid===target.jid?ui.lastResult:null;
  const duelSummary=last&&last.winner&&last.loser
    ? '<div class="duel-last-result '+(String(last.winner.jid)===String((ui.data.identity||{}).jid)?'win':'loss')+'"><strong>'+(String(last.winner.jid)===String((ui.data.identity||{}).jid)?'🏆 VITÓRIA':'💀 DERROTA')+'</strong><span>Vencedor: '+esc(last.winner.name||'Jogador')+(Number(last.reward||0)>0?' • '+money(last.reward):'')+'</span></div>'
    : '<div class="duel-last-result"><span>Escolha o adversário e inicie o confronto.</span></div>';

  return '<div class="card duel-arena-card">'+
    '<div class="section-title"><div><h3>⚔️ Arena de Duelo</h3><small>Confronto real usando ATK, DEF, SPD, crítico, equipamentos e bônus atuais.</small></div><span class="tag good">PVP</span></div>'+
    '<div class="duel-picker"><label>Adversário</label><select data-duel-target>'+members.map(m=>'<option value="'+esc(m.jid)+'" '+(m.jid===target.jid?'selected':'')+'>'+esc(m.push_name||'Jogador')+' • Lv.'+num(m.level||1)+'</option>').join('')+'</select></div>'+
    '<div class="duel-stage-live">'+
      '<div class="duel-fighter me">'+
        '<div class="duel-character-art">'+duelFighterPortrait(mine)+'</div>'+
        '<strong>'+esc(me.push_name||'Você')+'</strong><small>'+esc(mine.name)+' • Lv.'+num(me.level||1)+'</small>'+
        '<div class="duel-hp"><span>❤️ '+num(myHp)+'/'+num(myMax)+'</span><div class="progress"><span style="width:'+pct(myHp/myMax*100)+'%"></span></div></div>'+
        '<div class="duel-stats"><span>⚔️ '+num(myCombat.effective_atk??myCombat.atk)+'</span><span>🛡️ '+num(myCombat.effective_def??myCombat.def)+'</span><span>💨 '+num(myCombat.effective_spd??myCombat.spd)+'</span></div>'+duelGearProtection(myCombat)+
      '</div>'+
      '<div class="duel-versus">VS</div>'+
      '<div class="duel-fighter enemy">'+
        '<div class="duel-character-art">'+duelFighterPortrait(enemy)+'</div>'+
        '<strong>'+esc(target.push_name||'Jogador')+'</strong><small>'+esc(enemy.name)+' • Lv.'+num(target.level||1)+'</small>'+
        '<div class="duel-hp"><span>❤️ '+num(enemyHp)+'/'+num(enemyMax)+'</span><div class="progress"><span style="width:'+pct(enemyHp/enemyMax*100)+'%"></span></div></div>'+
        '<div class="duel-stats"><span>⚔️ '+num(target.effective_atk??target.atk??0)+'</span><span>🛡️ '+num(target.effective_def??target.def??0)+'</span><span>💨 '+num(target.effective_spd??target.spd??0)+'</span></div>'+duelGearProtection(target)+
      '</div>'+
    '</div>'+
    duelSummary+
    '<div class="hero-actions duel-actions"><button class="btn primary" data-duel-launch="'+esc(target.jid)+'" data-live-hp="'+(last?.staleHp===true?'1':'0')+'">⚔️ '+(last?.staleHp===true?'DUELAR COM HP ATUAL':'DUELAR AGORA')+'</button><button class="btn" data-duel-pet-launch="'+esc(target.jid)+'">🐾 DUELO DE PETS</button></div>'+
  '</div>';
}

async function loadAlphaArena(){
 const token=ui.token;
 if(!token||!ui.data?.rebootV2)return;
 try{
   const response=await api('/api/v1/me/arena');
   if(ui.token===token){ui.alphaArena=response.data;ui.alphaArenaError='';}
 }catch(err){if(ui.token===token){ui.alphaArena=null;ui.alphaArenaError=err.message;}}
}
function renderAlphaArena(){
 if(!ui.data?.rebootV2)return '';
 const a=ui.alphaArena;
 if(!a)return '<div class="section card"><h3>⚔️ Arena Alpha — Três Guardiões</h3><p>'+esc(ui.alphaArenaError||'Consulte os adversários virtuais e avance suas missões diárias.')+'</p><button class="btn" data-alpha-arena-refresh>Consultar Arena</button></div>';
 const last=ui.lastResult?.arena&&ui.lastResult?.ok?ui.lastResult:null;
 const level=Number(a.opponents?.[0]?.playerLevel||0);
 const disabled=Number(a.remaining)<=0||level<21;
 const summary=last?'<div class="notice '+(last.won?'good':'warn')+'">'+(last.won?'🏆 Vitória':'💀 Derrota')+' • '+esc(last.opening?.defender?.name||'Arena')+' • '+num(last.roundCount||0)+' rodadas • '+money(last.reward||0)+' • XP +'+num(last.winXpGain||0)+' • HP '+num(last.final?.attackerHp||0)+'/'+num(last.final?.attackerMaxHp||0)+(last.won?' • XP pet +'+num(last.petXpGain||0)+' • Fragmentos +'+num(last.fragments||0)+' • Missão diária registrada':'')+(last.achievement?' • Conquista: '+esc(last.achievement):'')+'</div>':'';
 return '<div class="section card"><div class="section-title"><div><h3>⚔️ Arena Alpha — Três Guardiões</h3><small>'+num(a.remaining)+'/'+num(a.limit)+' tentativas hoje • recarga de 10 min com PvP • sem ranking</small></div><button class="btn" data-alpha-arena-refresh>Atualizar</button></div>'+
 (level<21?'<div class="notice warn">Libera no nível 21.</div>':'')+summary+
 '<div class="grid three">'+(a.opponents||[]).map(n=>'<div class="card social-card"><div class="tag-row"><span class="tag">'+esc(n.label)+'</span><span class="tag">Lv.'+num(n.level)+'</span></div><h3>'+esc(n.name)+'</h3>'+duelFighterPortrait(characterForClass(n.classId))+'<p>'+esc(characterForClass(n.classId).name)+' • Despertar '+num(n.awakening)+'</p>'+
 Object.values(n.equipment||{}).filter(Boolean).map(g=>'<p>'+esc(g.name)+' • Lv.'+num(g.level)+' • '+num(g.stars)+'★</p>').join('')+
 '<p>🐾 '+esc(String(n.pet||'').replaceAll('_',' '))+' Lv.'+num(n.petLevel)+'</p><p>💰 '+money(n.cash)+' • XP '+num(n.xp)+' • XP pet '+num(n.petXp)+' • Fragmentos '+num(n.fragments)+'</p><button class="btn primary" data-alpha-arena-fight="'+esc(n.id)+'" '+(disabled?'disabled':'')+'>Desafiar</button></div>').join('')+'</div><small>Vitórias contam para a missão diária. HP e energia são reais. NPC não ocupa vaga.</small></div>';
}
function renderDuels(){
  if(!currentGroup()) return renderAlphaArena()+'<div class="notice warn">Conecte usando <b>!web</b> dentro do grupo para liberar os duelos reais.</div>';
  const members=roster().filter(x=>x.jid!==ui.data.identity.jid);
  return '<div class="page-head"><div><h2>Arena de Duelos</h2><p>Escolha um jogador do grupo e veja os dois personagens antes do confronto. O resultado usa os atributos reais do Alpha Bot.</p></div><span class="tag good">PVP REAL</span></div>'+
    renderAlphaArena()+renderDuelArena(members)+
    (ui.lastResult?resultPanel():'')+
    '<div class="section"><div class="section-title"><h3>Adversários disponíveis</h3><small>'+members.length+' jogador(es)</small></div><div class="grid three">'+
      (members.length?members.map(m=>'<div class="card social-card"><div class="tag-row"><span class="tag">'+esc(characterForClass(m.class_id).name)+'</span><span class="tag">Lv.'+num(m.level||1)+'</span></div><h3>'+esc(m.push_name||'Jogador')+'</h3><p>❤️ '+num(m.effective_hp??m.hp??0)+'/'+num(m.effective_max_hp??m.max_hp??0)+' • ⚔️ '+num(m.effective_atk??m.atk??0)+' • 🛡️ '+num(m.effective_def??m.def??0)+'</p><button class="btn primary" data-duel-select-only="'+esc(m.jid)+'">Selecionar adversário</button></div>').join(''):'<div class="empty">Nenhum adversário recente disponível.</div>')+
    '</div></div>';
}

function memberCard(m){
  return '<div class="card social-card"><div class="tag-row"><span class="tag">'+esc(characterForClass(m.class_id).name)+'</span><span class="tag">Lv.'+num(m.level||1)+'</span></div><h3>'+esc(m.push_name||'Jogador')+'</h3><p>'+num(m.messages||0)+' msgs • '+num(m.commands||0)+' comandos/7d</p>'+
    '<div class="pet-actions"><button class="btn primary" data-battle="'+esc(m.jid)+'">⚔️ Duelo</button><button class="btn" data-petduel="'+esc(m.jid)+'">🐾 Duelo Pet</button><button class="btn" data-coin-duel="'+esc(m.jid)+'">🪙 Cara/Coroa</button><button class="btn" data-rps-duel="'+esc(m.jid)+'">✊ PPT</button><button class="btn danger" data-rob="'+esc(m.jid)+'">🥷 Roubar</button><button class="btn good" data-transfer="'+esc(m.jid)+'">💸 PIX</button><button class="btn" data-loan-offer="'+esc(m.jid)+'">💳 Emprestar</button><button class="btn" data-relationship-propose="'+esc(m.jid)+'">💍 Pedir em casamento</button></div></div>';
}
function renderSocial(){
  const members=roster().filter(x=>x.jid!==ui.data.identity.jid);
  const rel=ui.data.relationship;
  if(!currentGroup()) return '<div class="notice warn">Conecte usando <b>!web</b> dentro do grupo para liberar interações com outros jogadores.</div>';
  const games=currentGroup().games||{}, me=ui.data.identity.jid;
  const coinPending=games['coin_duel:'+me]||null, rpsPending=games['rps_duel:'+me]||null;
  const pending=(coinPending||rpsPending)?'<div class="section card"><div class="section-title"><h3>Desafios pendentes</h3><small>Mesma sessão do grupo</small></div><div class="hero-actions">'+
    (coinPending?'<button class="btn good" data-coin-duel-accept>🪙 Aceitar Cara/Coroa • '+money(coinPending.amount)+'</button>':'')+
    (rpsPending?'<button class="btn good" data-rps-duel-accept>✊ Aceitar PPT • '+money(rpsPending.amount)+'</button>':'')+
    '</div></div>':'';
  return '<div class="page-head"><div><h2>Social</h2><p>Roubo, PIX, empréstimo, relacionamento, apostas PvP e atalhos para duelo usam os jogadores reais do grupo.</p></div><div class="hero-actions"><button class="btn primary" data-go-page="duels">⚔️ Abrir Arena de Duelos</button><span class="tag">'+members.length+' jogadores recentes</span></div></div>'+
    pending+
    '<div class="section card"><div class="section-title"><h3>Relacionamento</h3><small>Mesmo estado do WhatsApp</small></div>'+renderRelationship(rel)+(rel?'<div class="hero-actions section"><button class="btn danger" data-relationship-divorce>Divorciar</button></div>':'')+'</div>'+
    '<div class="section"><div class="section-title"><h3>Jogadores do grupo</h3><small>Ações sociais e PvP</small></div><div class="grid three">'+(members.length?members.map(memberCard).join(''):'<div class="empty">Nenhum outro jogador ativo nos últimos 7 dias.</div>')+'</div></div>'+resultPanel();
}

function renderMarket(){
  const ex=ui.extras||{}, market=ex.market||[], mine=ui.data.market||[], inv=ui.data.inventory||[];
  const available=inv.map(i=>({
    ...i,
    market_quantity:Math.max(0,Number(i.regular_sellable_quantity||0))
  })).map(i=>({...i,market_quantity:Math.min(i.market_quantity,Number(i.market_max_quantity??i.market_quantity))})).filter(i=>i.market_quantity>0 && i.sellable!==false);
  return '<div class="page-head"><div><h2>Mercado</h2><p>Os anúncios são os mesmos do comando !mercado e expiram conforme a regra do bot.</p></div><span class="tag">'+market.length+' ativos</span></div>'+
    '<div class="section-title"><h3>Anúncios ativos</h3><small>'+market.length+'</small></div>'+
    '<div class="grid cards">'+(market.length?market.map(x=>'<div class="card item-card"><div class="item-icon">📣</div><h3>'+esc(x.name)+'</h3><p>'+esc(x.seller_name||'Jogador')+' • x'+num(x.quantity)+' • expira em '+Math.ceil(Number(x.remaining_seconds||0)/60)+' min</p><strong>'+money(x.price)+'</strong><div class="item-actions">'+(x.seller_jid===ui.data.identity.jid?'<button class="btn danger" data-market-cancel="'+x.id+'">Cancelar</button>':'<button class="btn primary" data-market-buy="'+x.id+'">Comprar</button>')+'</div></div>').join(''):'<div class="empty">Nenhum anúncio ativo.</div>')+'</div>'+
    '<div class="section"><div class="section-title"><h3>Meus anúncios</h3><small>'+mine.length+'</small></div><div class="list">'+(mine.length?mine.map(x=>'<div class="list-row"><span>'+esc(x.name)+' x'+num(x.quantity)+'</span><span>'+money(x.price)+' <button class="btn danger" data-market-cancel="'+x.id+'">Cancelar</button></span></div>').join(''):'<div class="empty">Você não tem anúncios ativos.</div>')+'</div></div>'+
    '<div class="section card"><div class="section-title"><h3>Anunciar do inventário</h3><small>'+available.length+' itens disponíveis</small></div>'+
      (available.length?'<div class="market-inventory">'+available.map(i=>'<div class="market-inventory-row"><div><strong>'+esc(i.name)+'</strong><small>x'+num(i.market_quantity)+' livre(s)'+(i.equipped?' • 1 equipada protegida':'')+(Number(i.price)>0?' • referência '+money(i.price)+' cada':'')+'</small></div><button class="btn primary" data-market-announce="'+esc(i.item_id)+'" data-market-max="'+Number(i.market_quantity)+'" data-market-ref="'+Number(i.price||i.sell_unit||0)+'">Anunciar</button></div>').join('')+'</div>':'<div class="empty">Você não possui itens anunciáveis.</div>')+
    '</div>'+resultPanel();
}

function renderClan(){
  const ex=ui.extras||{},clan=ex.clan,clans=ex.clans||[];
  const members=Array.isArray(ex.clanMembers)?ex.clanMembers:[];
  const invitees=Array.isArray(ex.clanInvitable)?ex.clanInvitable:[];
  const leader=clan?.role==='leader';
  const dissolve=leader&&Number(clan?.members)===1;
  const actions=clan
    ? '<button class="btn good" data-clan-donate>Doar</button><button class="btn danger" data-clan-leave="'+(dissolve?esc(String(clan.id)):'')+'">'+(dissolve?'Excluir clã · R$ 10.000.000':'Sair do clã')+'</button>'
    : '<button class="btn primary" data-clan-create>Criar clã</button><button class="btn good" data-clan-accept>Aceitar convite</button>';
  const rows=members.map(m=>{
    const self=m.jid===ui.data?.identity?.jid;
    const canManage=leader&&!self&&m.role!=='leader';
    return '<div class="card clan-member-only"><h3>'+esc(self?'Você · '+(m.push_name||'Jogador'):m.push_name||'Jogador')+'</h3>'+
      '<p class="muted">'+(m.role==='leader'?'👑 Líder':'🛡️ Integrante')+'</p>'+
      (canManage?'<div class="pet-actions"><button class="btn danger" data-clan-kick="'+esc(m.jid)+'">Expulsar</button>'+
      '<button class="btn" data-clan-transfer="'+esc(m.jid)+'">Promover líder</button></div>':'')+'</div>';
  }).join('');
  const invite=clan&&leader?'<details class="clan-invite-section"><summary>➕ Convidar jogador sem clã</summary>'+
    (invitees.length?'<div class="hero-actions section"><select data-clan-invite-select aria-label="Jogador disponível">'+
      '<option value="">Selecione um jogador</option>'+invitees.map(m=>'<option value="'+esc(m.jid)+'">'+esc(m.push_name||'Jogador')+'</option>').join('')+'</select>'+
      '<button class="btn" data-clan-invite-selected>Enviar convite</button></div>':
      '<p>Não há jogadores recentes sem clã disponíveis para convite.</p>')+'</details>':'';
  return '<div class="page-head"><div><h2>Clã</h2><p>Gerencie os integrantes reais do seu clã e participe da Guerra de Clãs.</p></div></div>'+
    '<div class="card"><div class="section-title"><h3>'+esc(clan?.name||'Sem clã')+'</h3><small>'+(clan?'Clã sincronizado':'Entre ou crie um clã')+'</small></div>'+
      renderClanSummary(clan)+'<div class="hero-actions section">'+actions+'</div></div>'+
    renderClanLevelProgress(clan)+
    renderClanSiegePreview(ui)+
    (clan?'<div class="section"><div class="section-title"><h3>Membros do meu clã</h3><small>'+members.length+' registrado(s)</small></div>'+
      '<div class="grid three">'+(members.length?rows:'<div class="empty">Sincronizando integrantes do clã...</div>')+'</div>'+invite+'</div>':'')+
    '<div class="section card"><div class="section-title"><h3>Ranking de clãs</h3><small>'+clans.length+' listados</small></div>'+
      renderClanList(clans)+'</div>'+resultPanel();
}

function gameStatePanel(type,state){
  if(!state) return '<div class="game-state empty">Nenhuma sessão ativa.</div>';
  if(type==='quiz'){
    const opts=Array.isArray(state.a)?state.a:[];
    return '<div class="game-state"><span class="tag '+(state.difficulty==='difícil'?'epic':'')+'">'+esc(state.difficulty||'normal')+'</span><h4>'+esc(state.q||'Quiz ativo')+'</h4>'+
      (opts.length?'<div class="quiz-options">'+opts.map((o,i)=>'<div><b>'+(i+1)+'.</b> '+esc(o)+'</div>').join('')+'</div>':'')+'</div>';
  }
  if(type==='numero') return '<div class="game-state"><strong>🔢 Número entre 1 e 100</strong><small>Tentativas: '+num(state.attempts||0)+'/'+num(state.max||10)+'</small></div>';
  if(type==='forca') return '<div class="game-state"><strong class="hangman-word">'+esc(state.masked||'_ _ _ _')+'</strong><small>Dica: '+esc(state.hint||'—')+' • ❤️ '+num(state.lives||0)+' • Erradas: '+esc((state.wrong||[]).join(', ')||'nenhuma')+'</small></div>';
  if(type==='roulette_group'){
    const players=Object.values(state.players||{});
    return '<div class="game-state"><strong>🎯 Roleta aberta</strong><small>'+num(players.length)+' participante(s) • expira em '+Math.max(0,Math.ceil((Number(state.expiresAt||0)-Date.now())/1000))+'s</small></div>';
  }
  if(type==='tournament'){
    const players=state.players||[];
    return '<div class="game-state"><strong>🏆 Torneio aberto</strong><small>'+num(players.length)+' jogador(es) • entrada '+money(state.amount||0)+'</small></div>';
  }
  return '<div class="game-state"><span class="tag good">ATIVO</span></div>';
}

function renderAuctionV2(){
  const a=ui.auction||{};
  if(!a.available)return '<div class="page-head"><h2>🔨 Leilão 2.0</h2></div>'+
    '<div class="card"><h3>Leilão indisponível</h3><p>'+
    (a.requiresApproval?'Aguardando homologação no banco isolado.':'Nenhuma edição da nova temporada foi agendada.')+
    '</p><button class="btn" data-auction-refresh>Atualizar</button></div>';
  const accepting=Boolean(a.acceptingBids);
  const remaining=Math.max(0,Math.ceil((Number(a.endsAt||0)-Date.now()-ui.auctionClockOffset)/1000));
  const rows=(a.history||[]).map((h,i)=>'<div class="list-row"><span>Lote '+num(i+1)+' • '+esc(h.lot||'')+
    '</span><strong>'+(h.amount?money(h.amount):'Sem arremate')+'</strong></div>').join('');
  const input='<form data-auction-form><label for="auctionCustomAmount">Lance total (R$)</label>'+
    '<div class="game-answer"><input id="auctionCustomAmount" class="game-input" data-auction-amount type="number" inputmode="numeric" step="1" min="'+
    num(a.nextMinimum||500)+'" max="25000" placeholder="Mínimo: '+num(a.nextMinimum||500)+
    '" value="'+esc(ui.auctionAmount||'')+'" required'+(accepting?'':' disabled')+'>'+
    '<button class="btn primary" type="submit"'+(accepting&&!ui.auctionSubmitting?'':' disabled')+
    '>Registrar lance</button></div></form>';
  return '<div class="page-head"><div><h2>🔨 Leilão Alpha 2.0</h2>'+
    '<p>Prêmios iniciais ★1 Lv1. O valor do lance fica reservado e é devolvido se for superado.</p></div>'+
    '<span class="tag '+(accepting?'good':'')+'">'+(a.phase==='completed'?'ENCERRADO':accepting?'LANCES ABERTOS':'AGUARDANDO')+'</span></div>'+
    '<div class="grid stats">'+
    statCard('LOTE',num(a.lotIndex+1)+' / 3',a.lot?.itemId||'Sem lote')+
    statCard('MAIOR LANCE',a.bid?money(a.bid):'Nenhum','Sem dados pessoais de outros jogadores')+
    statCard('PRÓXIMO MÍNIMO',a.nextMinimum?money(a.nextMinimum):'—','Acréscimo de R$ 500')+
    statCard('TEMPO',a.endsAt?formatRemaining(remaining):'—','Cronometração do servidor')+'</div>'+
    '<section class="card section"><h3>Participar</h3><div class="hero-actions">'+
    '<button class="btn good" data-auction-increment'+(accepting&&!ui.auctionSubmitting?'':' disabled')+'>Lance mínimo '+money(a.nextMinimum||0)+'</button>'+
    '<button class="btn" data-auction-refresh>Atualizar</button></div>'+input+'</section>'+
    '<section class="card section"><h3>Lotes encerrados</h3>'+
    (rows?'<div class="list">'+rows+'</div>':'<p class="muted">Nenhum lote encerrado.</p>')+'</section>';
}
function renderAuction(){
  if(ui.auction?.enabled||ui.auction?.requiresApproval)return renderAuctionV2();
  const a=ui.auction;
  if(ui.auctionError)return '<div class="page-head"><h2>🔨 Leilão</h2></div><div class="card"><p>'+esc(ui.auctionError)+'</p><button class="btn" data-auction-refresh>Atualizar</button></div>';
  if(!a)return '<div class="page-head"><h2>🔨 Leilão</h2></div><div class="card">Carregando leilão...</div>';
  const active=Boolean(a.acceptingBids);
  const closed=a.phase==='completed';
  const running=a.phase==='running';
  const label=closed?'ENCERRADO':(active?'RECEBENDO LANCES':running?'AGUARDANDO APURAÇÃO':a.phase==='scheduled'?'AGENDADO':'AGUARDANDO ABERTURA');
  const remaining=Math.max(0,Math.ceil((Number(a.endsAt||0)-Date.now()-ui.auctionClockOffset)/1000));
  const timer=running?'<span data-auction-ends="'+num(a.endsAt||0)+'">'+formatRemaining(remaining)+'</span>':'—';
  const history=(a.history||[]).map(h=>'<div class="list-row"><div><strong>Lote '+num(h.lotNumber)+'</strong><small>'+
    (h.winner?'Arrematado por '+esc(h.winner.name)+' • '+money(h.winner.bid):'Sem arremate')+
    '</small>'+(h.rewards?.length?'<small>🎁 '+h.rewards.map(esc).join(' • ')+'</small>':'')+'</div></div>').join('');
  const recent=(a.recentBids||[]).slice().reverse().map(b=>'<div class="list-row"><div><strong>'+esc(b.name)+'</strong><small>Lance público</small></div><strong>'+money(b.value)+'</strong></div>').join('');
  const custom='<form data-auction-form><label for="auctionCustomAmount">Valor total do seu lance (R$)</label>'+
    '<div class="game-answer"><input id="auctionCustomAmount" class="game-input" data-auction-amount type="number" inputmode="numeric" step="1" min="'+num(a.nextMinimum)+'" placeholder="Mínimo: '+num(a.nextMinimum)+'" value="'+esc(ui.auctionAmount||'')+'" required'+(active?'':' disabled')+'>'+
    '<button class="btn primary" type="submit"'+(active&&!ui.auctionSubmitting?'':' disabled')+'>Ofertar valor</button></div></form>';
  return '<div class="page-head"><div><h2>🔨 '+esc(a.title||'Leilão')+'</h2><p>Mesmo leilão do WhatsApp. Os lances são públicos; o conteúdo de cada lote permanece secreto até o arremate.</p></div><span class="tag '+(active?'good':'')+'">'+label+'</span></div>'+
    '<div class="grid stats">'+
    statCard('LOTE',a.lotNumber?num(a.lotNumber)+' / '+num(a.totalLots):'—','🎁 Prêmio misterioso')+
    statCard('MAIOR LANCE',a.currentBid!=null?money(a.currentBid):'Nenhum',a.leader?a.leader:'Sem líder')+
    statCard('PRÓXIMO MÍNIMO',money(a.nextMinimum),'Incremento mínimo: '+money(a.step))+
    '<div class="card stat-card"><small>TEMPO RESTANTE</small><strong>'+timer+'</strong><span>Últimos 15s: +20s, até 2min extras</span></div>'+'</div>'+
    '<div class="grid two section">'+
    '<div class="card"><h3>Dar lance</h3><p>O valor é reservado da sua carteira e banco; se alguém superar seu lance, a reserva é devolvida.</p>'+
    (a.isLeading?'<p class="tag good">🏆 Você está vencendo este lote.</p>':'')+
    '<div class="hero-actions"><button class="btn good" data-auction-increment'+(active&&!ui.auctionSubmitting?'':' disabled')+'>+'+money(a.step||100000)+'</button></div>'+
    custom+'<p class="muted">O lance personalizado representa o valor total, não um acréscimo.</p></div>'+
    '<div class="card"><div class="section-title"><h3>Lances públicos deste lote</h3><button class="btn" data-auction-refresh>Atualizar</button></div>'+
    (recent?'<div class="list">'+recent+'</div>':'<p class="muted">Ainda não há lances registrados neste lote.</p>')+'</div></div>'+
    '<div class="section card"><h3>Lotes encerrados</h3>'+(history?'<div class="list">'+history+'</div>':'<p class="muted">Nenhum lote encerrado.</p>')+'</div>';
}

function renderGames(){
  const games=currentGroup()&&currentGroup().games||{};
  const groupLinked=Boolean(currentGroup());
  return '<div class="page-head"><div><h2>Minigames</h2><p>Resultados e apostas passam pelo mesmo motor do WhatsApp.</p></div><span class="tag '+(groupLinked?'good':'')+'">'+(groupLinked?'GRUPO VINCULADO':'SOLO')+'</span></div>'+
    '<div class="grid three">'+
      '<div class="card game-card"><div class="game-icon">🪙</div><h3>Cara ou Coroa</h3><p>Aposta individual, mesmo saldo real.</p><input class="game-input" data-coin-amount type="number" inputmode="numeric" min="1" value="1000"><div class="choice-row"><button class="btn" data-game-coin-choice="cara">Cara</button><button class="btn" data-game-coin-choice="coroa">Coroa</button></div></div>'+
      '<div class="card game-card"><div class="game-icon">🎰</div><h3>Roleta</h3><p>Aposta individual com escolha.</p><input class="game-input" data-roulette-amount type="number" inputmode="numeric" min="1" value="1000"><div class="choice-row"><button class="btn" data-game-roulette-choice="vermelho">🔴 Vermelho</button><button class="btn" data-game-roulette-choice="preto">⚫ Preto</button></div></div>'+
      '<div class="card game-card"><div class="game-icon">✊</div><h3>Pedra Papel Tesoura</h3><p>Partida rápida contra o sistema.</p><div class="choice-row"><button class="btn" data-game-rps-choice="pedra">✊ Pedra</button><button class="btn" data-game-rps-choice="papel">✋ Papel</button><button class="btn" data-game-rps-choice="tesoura">✌️ Tesoura</button></div></div>'+
      '<div class="card game-card"><div class="game-icon">🏰</div><h3>Masmorra</h3><p>Usa HP, atributos, equipamentos e tempos de recarga reais.</p><button class="btn primary" data-game-dungeon>Entrar</button></div>'+
      '<div class="card game-card"><h3>❓ Quiz do Grupo</h3>'+gameStatePanel('quiz',games.quiz)+'<div class="game-answer"><input class="game-input" data-quiz-input placeholder="Resposta ou número"><button class="btn good" data-quiz-answer>Responder</button></div><button class="btn" data-quiz-start>Iniciar</button></div>'+
      '<div class="card game-card"><h3>🔢 Número</h3>'+gameStatePanel('numero',games.numero)+'<div class="game-answer"><input class="game-input" data-number-input type="number" inputmode="numeric" min="1" placeholder="Seu número"><button class="btn good" data-number-guess>Chutar</button></div><button class="btn" data-number-start>Iniciar</button></div>'+
      '<div class="card game-card"><h3>🔤 Forca</h3>'+gameStatePanel('forca',games.forca)+'<div class="game-answer"><input class="game-input" data-hangman-input placeholder="Letra ou palavra"><button class="btn good" data-hangman-send>Enviar</button></div><button class="btn" data-hangman-start>Iniciar</button></div>'+
      '<div class="card game-card"><h3>🎯 Roleta em Grupo</h3>'+gameStatePanel('roulette_group',games.roulette_group)+'<p class="muted">Criação e entrada continuam disponíveis; formulário avançado será refinado na próxima etapa.</p><div class="pet-actions"><button class="btn" data-group-roulette-create>Criar</button><button class="btn" data-group-roulette-join>Entrar</button><button class="btn good" data-group-roulette-spin>Girar</button></div></div>'+
      '<div class="card game-card"><h3>🏆 Torneio</h3>'+gameStatePanel('tournament',games.tournament)+'<div class="pet-actions"><button class="btn" data-tournament-create>Criar</button><button class="btn" data-tournament-join>Entrar</button><button class="btn good" data-tournament-start>Iniciar</button></div></div>'+
    '</div>'+resultPanel();
}

function renderGroupMissionCard(ex){
  const board=ex.groupMissionLeaderboard||{}, mission=board.mission||ex.groupMission||null, rows=board.rows||[];
  if(!mission) return '<div class="empty">Nenhuma missão coletiva carregada.</div>';
  const target=Math.max(1,Number(mission.target||1)), progress=Number(mission.progress||0);
  return '<div class="section-title"><div><h3>Missão coletiva</h3><small>'+esc(mission.title||mission.mission_type||'Missão')+'</small></div><span class="tag '+(mission.completed?'good':'')+'">'+num(progress)+'/'+num(target)+'</span></div>'+
    '<div class="progress"><span style="width:'+pct(progress/target*100)+'%"></span></div>'+
    '<p>Recompensa total: <strong>'+money(mission.reward_cash||0)+'</strong> • distribuição proporcional à contribuição.'+(Number(mission.reward_cash)>=100000?' Mínimo de dois contribuintes.':'')+'</p>'+
    (rows.length?'<div class="list">'+rows.slice(0,10).map(r=>'<div class="list-row"><span>#'+num(r.position)+' '+esc(r.push_name||'Jogador')+'</span><strong>'+num(r.contribution)+' • '+money(r.share||0)+'</strong></div>').join('')+'</div>':'<div class="empty">Ainda sem contribuição registrada.</div>')+
    '<div class="hero-actions"><button class="btn good" data-group-mission-claim>Resgatar minha parte</button></div>';
}
function renderGroupEventCard(ex){
  const e=ex.groupEvent||null, nowSec=Math.floor(Date.now()/1000);
  if(!e || e.claimed || Number(e.expires_at||0)<=nowSec){
    return '<div class="section-title"><h3>Evento relâmpago do grupo</h3><small>Nenhum evento disponível agora</small></div><p>Quando surgir uma maleta, PIX misterioso ou tesouro no grupo, o Web enxergará o mesmo evento.</p>';
  }
  const remain=Math.max(0,Number(e.expires_at||0)-nowSec);
  const labels={maleta:'💼 Maleta de dinheiro',pix:'💸 PIX misterioso',tesouro:'🧰 Pequeno tesouro'};
  return '<div class="section-title"><div><h3>'+esc(labels[e.event_type]||titleCase(e.event_type))+'</h3><small>Evento compartilhado com o WhatsApp</small></div><span class="tag good">'+remain+'s</span></div>'+
    '<p>Recompensa base: <strong>'+money(e.reward_cash||0)+'</strong></p>'+
    '<button class="btn primary" data-group-event-claim>Resgatar agora</button>';
}

function renderExpeditions(rows){
  rows=rows||[];
  if(!rows.length) return '<div class="empty">Nenhum pet em expedição.</div>';
  const nowSec=Math.floor(Date.now()/1000);
  return '<div class="grid cards">'+rows.map(e=>{
    const remain=Math.max(0,Number(e.ends_at||0)-nowSec);
    const h=Math.floor(remain/3600),m=Math.ceil((remain%3600)/60);
    const ready=remain<=0;
    const trait=e.trait||{};
    const bonuses=[];
    if(Number(trait.xp)>0) bonuses.push('+'+Math.round(Number(trait.xp)*100)+'% XP');
    if(Number(trait.cash)>0) bonuses.push('+'+Math.round(Number(trait.cash)*100)+'% dinheiro');
    if(trait.item) bonuses.push('chance de item');
    return '<div class="card expedition-card"><div class="tag-row"><span class="tag '+(ready?'good':'')+'">'+(ready?'PRONTO':'EM EXPEDIÇÃO')+'</span><span class="tag">'+num(e.hours)+'h</span></div>'+
      '<h3>🐾 '+esc(e.pet_name||titleCase(e.species||'pet'))+'</h3>'+
      '<p>'+esc(titleCase(e.species||''))+' • Lv.'+num(e.level||1)+'</p>'+
      '<div class="grid two expedition-rewards"><div><small>XP previsto</small><strong>+'+num(e.pet_xp||0)+'</strong></div><div><small>Dinheiro</small><strong>'+money(e.cash_reward||0)+'</strong></div></div>'+
      '<p class="muted">'+(bonuses.length?bonuses.join(' • '):'Sem bônus especial')+'</p>'+
      '<div class="expedition-time">'+(ready?'✅ Pode resgatar agora':'⏳ Retorna em '+(h>0?h+'h ':'')+m+'min')+'</div></div>';
  }).join('')+'</div>';
}


function eventCenterPhase(startsAt,endsAt,now=Date.now()){
  return now<Number(startsAt)?'upcoming':now<Number(endsAt)?'active':'finished';
}
function eventCenterTime(ms,withDay=false){
  const t=Number(ms||0);
  if(!Number.isFinite(t)||t<=0)return '—';
  return new Date(t).toLocaleString('pt-BR',{
    timeZone:'America/Sao_Paulo',
    ...(withDay?{day:'2-digit',month:'2-digit'}:{}),
    hour:'2-digit',minute:'2-digit'
  });
}
function eventCenterRemaining(until,now=Date.now()){
  const ms=Math.max(0,Number(until||0)-now);
  if(!ms)return 'Prazo encerrado';
  const minutes=Math.ceil(ms/60000);
  if(minutes<60)return minutes+' min';
  return Math.floor(minutes/60)+'h '+String(minutes%60).padStart(2,'0')+'min';
}
function eventCenterCard(info){
  const start=Number(info.startsAt||0),end=Number(info.endsAt||0);
  const phase=info.phase||'active';
  const chip=phase==='active'?'● ACONTECENDO':phase==='upcoming'?'◷ EM BREVE':'✓ ENCERRADO';
  const timer=start&&end
    ? '<span class="event-center-timer" data-event-countdown="'+(phase==='upcoming'?start:end)+'" data-event-status="'+phase+'">'+
        (phase==='finished'?'Encerrado':(phase==='upcoming'?'Começa em ':'Termina em ')+eventCenterRemaining(phase==='upcoming'?start:end))+
      '</span>':'';
  const when=start&&end
    ? '<div class="event-center-schedule">📅 '+eventCenterTime(start,true)+' — '+eventCenterTime(end,true)+' (Brasília)</div>'
    : '';
  return '<article class="card event-center-card event-center-'+phase+'" id="event-'+esc(info.id)+'">'+
    '<div class="event-center-card-top"><span class="event-center-art">'+esc(info.icon||'🎉')+'</span>'+
      '<div class="event-center-card-title"><span class="event-center-category">'+esc(info.category||'Evento')+'</span>'+
        '<h3>'+esc(info.title)+'</h3></div>'+
      '<span class="event-center-state '+phase+'">'+chip+'</span></div>'+
    when+
    '<p class="event-center-desc">'+esc(info.description||'')+'</p>'+
    (info.reward?'<div class="event-center-reward"><span>🎁 Recompensas</span><strong>'+esc(info.reward)+'</strong></div>':'')+
    (info.extra||'')+
    '<div class="event-center-actions">'+(info.actions||'')+timer+'</div>'+
    '</article>';
}
function eventCenterMimicCard(mimic){
  if(!mimic)return '';
  const now=Date.now(),phase=eventCenterPhase(mimic.startsAt,mimic.endsAt,now);
  const progress=mimic.progress||{},hunts=Number(progress.hunts||0);
  const rewards=Array.isArray(mimic.milestones)?mimic.milestones:[];
  const next=rewards.find(m=>hunts<Number(m.hunts||0));
  const leaderboard=Array.isArray(mimic.leaderboard)?mimic.leaderboard:[];
  const available=!mimic.unavailable;
  let progressHtml='<div class="event-center-player"><div class="event-center-player-head">'+
    '<strong>🎯 Suas caçadas: '+num(hunts)+'/'+num(mimic.maxHunts||60)+'</strong>'+
    '<span>🏆 '+num(progress.points||0)+' pontos'+(progress.rank?' • #'+num(progress.rank):'')+'</span></div>'+
    '<div class="progress"><span style="width:'+pct(hunts/Math.max(1,Number(mimic.maxHunts||60))*100)+'%"></span></div>'+
    '<div class="event-center-pieces"><span>🧩 '+num(progress.fragments||0)+' fragmentos</span><span>💰 '+money(progress.cash||0)+'</span><span>✨ '+num(progress.xp||0)+' XP</span></div>'+
    (next?'<small>🎯 Próxima meta: '+num(next.hunts)+' caçadas • '+esc(next.reward)+'</small>':hunts>=60?'<small>🏅 Todas as metas alcançadas!</small>':'')+
    (phase==='active'&&Number(progress.nextAt||0)>now?
      '<small class="event-center-cooldown" data-event-countdown="'+Number(progress.nextAt)+'" data-event-status="cooldown">⏳ Próxima caça em '+eventCenterRemaining(progress.nextAt)+'</small>':'')+
    '</div>';
  if(!available)progressHtml='<div class="notice warn">O status dos Mimics está temporariamente indisponível. Consulte <strong>!mimic status</strong> no WhatsApp.</div>';
  const goals='<div class="event-center-goals">'+rewards.map(m=>{
    const done=hunts>=Number(m.hunts||0);
    return '<div class="event-center-goal '+(done?'done':'')+'"><span>'+ (done?'✓':'○')+' '+num(m.hunts)+' caçadas</span><strong>'+esc(m.reward)+'</strong></div>';
  }).join('')+'</div>';
  const leaderRows=leaderboard.map(row=>{
    const medal=Number(row.position)===1?'🥇':Number(row.position)===2?'🥈':Number(row.position)===3?'🥉':'🏅';
    return '<div class="event-center-rank"><span>'+medal+' #'+num(row.position)+' '+esc(row.name)+'</span><strong>'+num(row.points)+' pts</strong></div>';
  }).join('');
  const ranking=available?'<details class="event-center-ranking"><summary>🏆 Ver ranking global dos dois grupos'+(mimic.prizesFinalized?' • resultado final':'')+'</summary>'+
    (leaderRows||'<p class="muted">Ainda não há caçadas registradas.</p>')+
    '<small>Premiação do Top 3: R$ 300 mil • R$ 200 mil • R$ 100 mil.</small>'+
    '</details>':'';
  const actions=phase==='active'
    ?'<button class="btn primary" data-event-copy="!mimic">📋 Copiar !mimic</button><button class="btn" data-event-copy="!mimic status">Meu status</button>'
    :'<button class="btn" data-event-copy="!mimic ranking">Copiar ranking</button>';
  const trades=phase!=='upcoming'&&now<Number(mimic.endsAt||0)+20*60000
    ?'<div class="event-center-trades">Troque fragmentos no WhatsApp: <button class="btn" data-event-copy="!mimic trocar rara">🔵 10 por Rara</button><button class="btn" data-event-copy="!mimic trocar epica">🟣 25 por Épica</button></div>':'';
  return eventCenterCard({
    id:'mimic',icon:'👹',category:'Evento global • Dois grupos',title:'Invasão dos Mimics',
    phase,startsAt:mimic.startsAt,endsAt:mimic.endsAt,
    description:'Caçadas a cada 2 minutos, até 60 tentativas por jogador. O ranking é compartilhado entre os dois grupos.',
    reward:'R$ 6–14 mil e 100–250 XP por caça; caixas nas metas e até R$ 300 mil no ranking.',
    extra:progressHtml+goals+ranking+trades+
      '<p class="event-center-whatsapp">📱 Para participar, envie o comando no grupo do WhatsApp. O site mostra seu progresso, mas não executa a caçada.</p>',
    actions
  });
}
function renderBingoV2Card(){
 const b=ui.bingoV2;
 if(!b?.enabled||!b.available)return '';
 const marked=new Set(b.drawn||[]);
 const card=b.card?'<div class="event-center-player"><strong>Sua cartela</strong><div class="event-center-pieces">'+
   b.card.map(n=>'<span>'+(n==null?'⭐ LIV':(marked.has(n)?'✅ ':'○ ')+num(n))+'</span>').join('')+
   '</div></div>':'<p class="muted">Você ainda não comprou sua cartela.</p>';
 const register=b.phase==='registration'&&Date.now()<Number(b.startAt||0)&&Date.now()<Number(b.endAt||0)&&!b.card;
 const closed=['completed','cancelled'].includes(b.phase)||Number(b.endAt)<=Date.now();
 const prizes=Object.entries(b.prizes||{}).map(([name,x])=>'<span>'+esc(name)+' • '+money(x.amount||0)+'</span>').join('');
 return '<section class="event-center-section"><div class="card"><div class="section-title"><h3>🎰 Bingo Alpha 2.0</h3>'+
  '<small>'+esc(({registration:'Inscrições abertas',running:'Em andamento',completed:'Encerrado',cancelled:'Cancelado'})[b.phase]||'Edição anterior')+'</small></div>'+
  '<p>Uma cartela por jogador • '+money(b.price||500)+' • até '+money(b.maxEmission||9000)+' de premiação global.'+(b.flash?' Cartela cheia: 3 épicas, 2 raras e 1 rara para os três primeiros.':'')+'</p>'+
  '<p class="muted">Início: '+new Date(Number(b.startAt)).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'})+
  ' • '+num((b.drawn||[]).length)+'/'+num(b.numberCount||40)+' números sorteados</p>'+card+
  (prizes?'<div class="event-center-pieces">'+prizes+'</div>':'')+
  (closed?'':'<div class="hero-actions"><button class="btn primary" data-bingo-v2-buy'+
    (register&&!ui.bingoV2Busy?'':' disabled')+'>'+
    (b.card?'Cartela adquirida':register?'Comprar cartela por '+money(b.price||500):'Inscrições fechadas')+'</button>'+
  '<button class="btn" data-bingo-v2-refresh>Atualizar</button></div>')+'</div></section>';
}

const natalPending=new Map();
let natalStatusRevision=0;
let natalBusy=false;
const natalLabels={xp:'XP',pet:'XP de pet',sorte:'Sorte nas caixas',dinheiro:'Dinheiro'};
function renderNatalCard(s){
  if(!s)return '';
  const catalog=s.products||[],holdings=s.holdings||{},purchases=s.purchases||{};
  const second=s.phase==='second'?(s.phase2Products||[]):[];
  const tab=ui.natalTab||'shop';
  const effects=p=>(p.effects||[]).map(e=>'2× '+(natalLabels[e]||e)).join(' + ');
  const row=(p,kind)=>{
    const used=catalog.filter(q=>q.group===p.group).reduce((n,q)=>n+Number(purchases[q.id]||0),0);
    const left=Math.max(0,Math.min(Number(s.limits?.[p.group]||0)-used,p.family?2-Number(purchases[p.id]||0):Infinity));
    const owned=Number(holdings[p.id]||0);
    const active=(s.activations||[]).some(a=>Number(a.endsAt)>Date.now()&&(catalog.find(q=>q.id===a.id)?.effects||[]).some(e=>(p.effects||[]).includes(e)));
    const disabled=natalBusy||ui.eventCenterLoading||(kind==='buy'?(left<1||Number(s.stars)<p.price):owned<1||active);
    return '<div class="list-row"><div><strong>'+esc(p.name)+'</strong><small>'+esc(p.effects?effects(p)+' • '+p.minutes+' min':('Quantidade: '+p.quantity))+' • '+(kind==='buy'?'Restam '+num(left)+' compras':'Estoque ×'+num(owned))+'</small></div><button class="btn primary" data-natal-'+kind+'="'+esc(p.id)+'" '+(disabled?'disabled':'')+'>'+(kind==='buy'?'⭐ '+num(p.price):'Ativar')+'</button></div>';
  };
  const active=(s.activations||[]).filter(a=>Number(a.endsAt)>Date.now()).map(a=>'<div class="list-row"><span>'+esc(catalog.find(p=>p.id===a.id)?.name||a.id)+'</span><strong>'+Math.ceil((a.endsAt-Date.now())/60000)+' min</strong></div>').join('');
  const natalExclusiveArt={phase2_noel_blade:'/assets/items/natal_lamina_noel_20261225.svg',phase2_noel_reindeer:'/assets/pet-portraits/rena_noel_20261225.svg'};
  const specialShop='<p>'+(s.earningOpen?'25 a 31/12 • Missões reabertas até 31/12: até 20 ⭐/dia.':'25 a 31/12 • Use suas estrelas acumuladas.')+'</p><div class="list">'+second.map(p=>{const left=Math.max(0,p.limit-Number(purchases[p.id]||0));const art=Object.hasOwn(natalExclusiveArt,p.id)?'<img src="'+natalExclusiveArt[p.id]+'" alt="'+esc(p.name)+'" width="56" height="56" loading="lazy" style="flex:none;border-radius:8px;object-fit:contain">':'';return '<div class="list-row"><div style="display:flex;gap:8px;align-items:center;min-width:0">'+art+'<div><strong>'+esc(p.name)+'</strong><small>'+esc(p.detail)+' • Restam '+num(left)+' compras</small></div></div><button class="btn primary" data-natal-buy="'+esc(p.id)+'" '+(natalBusy||ui.eventCenterLoading||left<1||Number(s.stars)<p.price?'disabled':'')+'>⭐ '+num(p.price)+'</button></div>';}).join('')+'</div>';
  const shop='<h4>🎁 Loja natalina</h4>'+(s.phase==='second'?specialShop:s.phase==='first'?'<p>Até 24/12. Limites compartilhados por categoria.</p><div class="natal-category" data-natal-spoiler><h4>🎄 Em breve — 25/12</h4><p>⚔️ Arma especial</p><p>🦌 Pet especial</p><p>🔒 Reserve suas estrelas para a nova loja de Natal.</p></div><div class="list">'+[['silver','Prateadas'],['gold','Douradas'],['supreme','Suprema de Natal'],['stone','Pedras épicas'],['box','Caixas'],['potion','Poções de pet']].map(([id,label])=>{const rows=catalog.filter(p=>p.group===id);return rows.length?'<div class="natal-category"><h4>'+label+'</h4>'+rows.map(p=>row(p,'buy')).join('')+'</div>':'';}).join('')+'</div>':(s.phase==='closed'?'<p>Lojas de Natal encerradas. Saldo preservado.</p>':'<p>Primeira loja indisponível. Saldo preservado.</p>'));
  const bag='<h4>⏳ Minhas ampulhetas</h4><div class="list">'+(catalog.filter(p=>p.effects&&Number(holdings[p.id])>0).map(p=>row(p,'activate')).join('')||'<small>Nenhuma ampulheta disponível.</small>')+'</div><h4>Bônus ativos</h4><div class="list">'+(active||'<small>Nenhum bônus ativo.</small>')+'</div><p>Vinculadas à conta. Efeitos iguais não acumulam.</p>';
  const ranking='<h4>🏆 Ranking de Natal</h4><p>Total de estrelas conquistadas, incluindo as gastas na loja. Até 50 jogadores.</p><div class="list">'+(Array.isArray(s.ranking)?(s.ranking.map(r=>'<div class="list-row"><div><strong>'+esc(['🥇','🥈','🥉'][Number(r.position)-1]||num(r.position)+'º')+' '+esc(r.name)+'</strong><small>Saldo disponível: '+num(r.balance)+' ⭐</small></div><strong>'+num(r.earned)+' ⭐</strong></div>').join('')||'<small>Nenhum participante registrado.</small>'):'<p>Ranking indisponível. Atualize a Central de Eventos.</p>')+'</div>';
  const missionRows=(s.missions||[]).map(m=>{
    const value=Math.max(0,Number(m.value)||0),target=Math.max(1,Number(m.target)||1);
    const count=m.unit==='segundos'?num(Math.floor(value/60))+'/'+num(target/60)+' min':num(value)+'/'+num(target);
    return '<div class="natal-category"><div class="list-row"><div><strong>'+esc(m.title)+'</strong><small>'+esc(count)+(m.completed?' • Concluída':'')+'</small></div><strong>'+(m.completed?'Concluída':'Recompensa: '+num(m.stars)+' ⭐')+'</strong></div><div class="progress"><span style="width:'+pct(100*value/target)+'%"></span></div></div>';
  }).join('');
  const activityBonusRows=(s.activityBonuses||[]).map(m=>'<div class="list-row"><span>'+esc(m.title)+'</span><strong>'+(m.completed?'Concluída':'1 ⭐ extra')+'</strong></div>').join('');
  const activityBonusPanel=activityBonusRows?'<h4>Missões bônus diárias (+3 ⭐)</h4><div class="list">'+activityBonusRows+'</div><p>'+num(s.activityBonusToday||0)+'/3 ⭐ • uma por atividade/dia. Sono e carpina contam ao finalizar/resgatar; GT oficial pela prova concluída.</p>':'';
  const rules=s.phase==='closed'?'<h4>Evento encerrado</h4><p>As estrelas não podem mais ser usadas nas lojas de Natal.</p>':s.phase==='second'&&!s.earningOpen?'<h4>Missões pausadas</h4><p>Use suas estrelas acumuladas na loja especial.</p>':'<h4>Como ganhar estrelas</h4><div class="list">'+(missionRows||'<p>Progresso indisponível. Atualize a Central de Eventos.</p>')+'</div>'+activityBonusPanel+'<h4>Bônus semanal (fora do limite diário)</h4><div class="list-row"><span>Boss semanal vencido (mín. 10 mil de dano)</span><strong>'+(s.weeklyBoss?.completed?'Concluído hoje':'10 ⭐ extras')+'</strong></div><p>Bônus recebido hoje: '+num(s.bonusToday||0)+' ⭐</p><p>Complete todas as seis metas para ganhar 20 estrelas por dia. Cada recompensa é liberada somente ao concluir a meta. Raidlote conta apenas nas metas de Raid automática. Vale a modalidade do dia da vitória. Mineração: ao resgatar, os ciclos remunerados contam no dia em que você minerou (Brasília), inclusive saída antecipada. Horas futuras não contam.</p><h4>Como funcionam os bônus</h4><p>XP: Dungeon, Raids/Boss, Raidlote reduzido e coleta proporcional. Pet: atividades manuais, Raids/Boss manuais. Sorte: raridade das caixas. Dinheiro: atividades elegíveis, lucro de Raid manual e coleta proporcional.</p>';
  return '<section class="section card"><div class="section-title"><h3>🎄 Natal Alpha 2026</h3><strong>⭐ '+num(s.stars)+'</strong></div><p>Estrelas hoje: '+num(s.earnedToday)+'/'+num(s.dailyLimit)+' • horário de Brasília</p><div class="progress"><span style="width:'+pct(100*s.earnedToday/Math.max(1,s.dailyLimit))+'%"></span></div><div class="event-tabs">'+[['shop','🎁 Loja'],['bag','⏳ Ampulhetas'],['rules','🎯 Missões'],['ranking','🏆 Ranking']].map(([id,label])=>'<button class="btn '+(tab===id?'primary':'')+'" data-natal-tab="'+id+'" aria-pressed="'+(tab===id)+'">'+label+'</button>').join('')+'</div>'+(tab==='bag'?bag:tab==='rules'?rules:tab==='ranking'?ranking:shop)+'</section>';
}
async function natalWebAction(action,id){
  if(natalBusy||ui.eventCenterLoading||!ui.token)return;
  const state=ui.eventCenter?.natal;
  const p=[...(state?.products||[]),...(state?.phase==='second'?state.phase2Products||[]:[])].find(p=>p.id===id);
  if(!p)return;
  if(!confirm(action==='buy'?'Comprar '+p.name+' por '+p.price+' estrelas?':'Ativar '+p.name+' por '+p.minutes+' minutos?'))return;
  const token=ui.token,key=action+':'+id;
  const requestKey=natalPending.get(key)||crypto.randomUUID();
  natalPending.set(key,requestKey);
  natalBusy=true;render();
  try{
    const response=await api('/api/v1/me/natal',{method:'POST',body:JSON.stringify({action,id,requestKey})});
    if(ui.token!==token)return;
    if(!response.natal)throw Error('Não foi possível confirmar o saldo. Repita a mesma operação.');
    natalStatusRevision++;
    ui.eventCenter={...ui.eventCenter,natal:response.natal};
    natalPending.delete(key);
    toast(action==='buy'?'Compra concluída • saldo ⭐ '+response.natal.stars:'Ampulheta ativada!');
    if(action==='buy')await sync(true,true).catch(()=>null);
  }catch(err){if(ui.token===token)toast(err.message);}
  finally{if(ui.token===token){natalBusy=false;render();}}
}

function renderEvents(){
  const now=Date.now();
  const data=ui.eventCenter||{},group=currentGroup(),extras=ui.extras||{};
  const items=[];
  // Cronograma oficial vindo do mesmo catálogo usado pelo Boss do WhatsApp.
  // Exibe hoje e a próxima edição antes de começar, sem criar uma segunda batalha.
  for(const edition of Array.isArray(data.sevenSins)?data.sevenSins:[]){
    const actualDone=edition.boss?.active===false&&Boolean(edition.boss?.outcome);
    const phase=actualDone?'finished':eventCenterPhase(edition.startsAt,edition.endsAt,now);
    const completed=Number(edition.essencesTotal??14);
    const editionBoxes=Number(edition.maxCollabBoxes??Math.floor(completed/7));
    const fullClearBonus=Number(edition.completionBonus??0);
    const phases=Array.isArray(edition.phases)?edition.phases:[];
    const activeBoss=edition.boss?.active?edition.boss:null;
    const live=activeBoss?
      '<div class="event-center-boss-hp"><strong>👹 '+esc(activeBoss.name||'Boss atual')+' • ❤️ '+num(activeBoss.hp)+'/'+num(activeBoss.maxHp||1)+'</strong>'+
      '<div class="progress"><span style="width:'+pct(Number(activeBoss.hp||0)/Math.max(1,Number(activeBoss.maxHp||1))*100)+'%"></span></div></div>':'';
    const bossDetails='<details class="event-center-ranking"><summary>⚔️ Ver os oito Bosses e sua dificuldade</summary>'+
      '<div class="event-center-goals">'+phases.map((p,i)=>'<div class="event-center-goal"><span>'+num(i+1)+'º '+esc(p.name)+'</span><strong>❤️ '+num(p.hp)+' HP • ⚔️ '+num(p.atk)+' ATK</strong></div>').join('')+'</div></details>';
    const extra='<div class="event-center-player"><strong>🩸 '+num(edition.essencesPerSin||2)+' essências por Pecado'+(fullClearBonus>0?' • +'+num(fullClearBonus)+' ao completar os 8':' • sem essências extras na conclusão desta edição')+'</strong>'+
      '<div class="event-center-pieces"><span>❤️ '+num(edition.totalHp||5400000)+' HP somados</span><span>🎯 '+num(edition.minimumDamage||10000)+' dano por Boss</span>'+
      '<span>🎁 '+num(completed)+' essências = '+num(editionBoxes)+' invocações</span></div></div>'+
      live+bossDetails+
      '<p class="event-center-whatsapp">📱 Combate global pelo WhatsApp com <strong>!atacar</strong>. A Raid dos Sete Pecados para farmar Fragmentos da Ascensão é independente. Armas e armaduras repetidas ficam guardadas para futura forja.</p>';
    const command=phase==='active'?'!atacar':'!7pecados';
    items.push({id:edition.id,phase,from:Number(edition.startsAt||0),to:Number(edition.endsAt||0),html:eventCenterCard({
      id:edition.id,icon:'🌈',category:'Collab global • Edição '+num(edition.edition||1),
      title:'Boss dos Sete Pecados',phase,startsAt:edition.startsAt,endsAt:edition.endsAt,
      description:'Sete Pecados + Azazel em sequência. Os jogadores que contribuírem recebem as mesmas essências, independentemente do ranking.',
      reward:num(completed)+' essências e até '+num(editionBoxes)+' invocações por edição completa; dinheiro, XP, caixas e insígnia conforme regras.',
      extra,
      actions:'<button class="btn primary" data-event-copy="'+command+'">📋 Copiar '+command+'</button>'
    })});
  }
  if(data.mimic){
    const e=data.mimic;
    items.push({id:'mimic',phase:eventCenterPhase(e.startsAt,e.endsAt,now),from:Number(e.startsAt),to:Number(e.endsAt),html:eventCenterMimicCard(e)});
  }
  if(data.saturdayRaid){
    const e=data.saturdayRaid,phase=eventCenterPhase(e.startsAt,e.endsAt,now);
    items.push({id:'saturday',phase,from:e.startsAt,to:e.endsAt,html:eventCenterCard({
      id:'saturday',icon:'⚔️',category:'Evento de Raid',title:'Caçada de Sábado',phase,
      startsAt:e.startsAt,endsAt:e.endsAt,
      description:'Bônus aplicado nas Raids vencidas e concluídas durante o período. Dinheiro, XP dos pets, materiais e drops permanecem normais.',
      reward:'+50% de XP do jogador nas Raids '+(e.levels||[50,60,65,70]).join(', ')+'. Não acumula com outro bônus temporário de XP de Raid.',
      actions:'<button class="btn primary" data-go-page="raids">⚔️ Abrir Raids</button>'
    })});
  }
  const double=data.rebootV2?null:ui.data?.events?.doubleReward;
  if(double&&Number(double.endsAt||0)>now&&Number(double.startsAt||0)>0){
    const phase=eventCenterPhase(double.startsAt,double.endsAt,now);
    items.push({id:'double',phase,from:double.startsAt,to:double.endsAt,html:eventCenterCard({
      id:'double',icon:'🔥',category:'Bônus de recompensa',title:'Evento de multiplicadores',
      phase,startsAt:double.startsAt,endsAt:double.endsAt,
      description:'Multiplicadores aplicados automaticamente apenas às atividades elegíveis no servidor.',
      reward:'Dinheiro ×'+num(double.moneyMultiplier||1)+' • XP ×'+num(double.xpMultiplier||1),
      actions:'<button class="btn" data-go-page="activities">Ver atividades</button>'
    })});
  }
  const lucky=data.rebootV2?null:ui.data?.events?.luckyBox;
  if(lucky&&Number(lucky.endsAt||0)>now&&Number(lucky.startsAt||0)>0){
    const phase=eventCenterPhase(lucky.startsAt,lucky.endsAt,now);
    items.push({id:'lucky',phase,from:lucky.startsAt,to:lucky.endsAt,html:eventCenterCard({
      id:'lucky',icon:'🎁',category:'Evento de caixas',title:'Caixa da Sorte',
      phase,startsAt:lucky.startsAt,endsAt:lucky.endsAt,
      description:'As caixas abertas durante o período recebem o multiplicador configurado pelo bot.',
      reward:'Multiplicador da Caixa da Sorte ×'+num(lucky.multiplier||2),
      actions:'<button class="btn" data-go-page="inventory">Abrir inventário</button>'
    })});
  }
  const liveBoss=group?.bossEvent;
  if(liveBoss&&Number(liveBoss.hp||0)>0&&liveBoss.active!==false&&(!liveBoss.endsAt||Number(liveBoss.endsAt)>now)){
    items.push({id:'boss',phase:'active',from:Number(liveBoss.startedAt||now),to:Number(liveBoss.endsAt||0),html:eventCenterCard({
      id:'boss',icon:'👹',category:'Boss de evento',title:liveBoss.name||'Boss especial',
      phase:'active',startsAt:0,endsAt:0,
      description:'Combate global ativo. O HP e a premiação seguem as regras do WhatsApp.',
      reward:'Confira recompensas e classificação na página do Boss.',
      extra:'<div class="event-center-boss-hp"><strong>❤️ '+num(liveBoss.hp)+'/'+num(liveBoss.maxHp||1)+'</strong><div class="progress"><span style="width:'+pct(Number(liveBoss.hp||0)/Math.max(1,Number(liveBoss.maxHp||1))*100)+'%"></span></div></div>',
      actions:'<button class="btn primary" data-go-page="boss">Atacar Boss</button>'
    })});
  }
  const flash=extras.groupEvent;
  if(group&&flash&&!flash.claimed&&Number(flash.expires_at||0)*1000>now){
    const deadline=Number(flash.expires_at)*1000;
    const labels={maleta:'💼 Maleta misteriosa',pix:'💸 PIX misterioso',tesouro:'🧰 Tesouro relâmpago'};
    items.push({id:'flash',phase:'active',from:Number(flash.spawned_at||0)*1000,to:deadline,html:eventCenterCard({
      id:'flash',icon:'🎁',category:'Evento relâmpago do grupo',
      title:labels[flash.event_type]||'Recompensa surpresa',
      phase:'active',startsAt:Number(flash.spawned_at||0)*1000,endsAt:deadline,
      description:'Resgate antes do prazo. A premiação segue as regras atuais do grupo.',
      reward:money(flash.reward_cash||0),
      actions:'<button class="btn good" data-group-event-claim>Resgatar prêmio</button>'
    })});
  }
  // Missões coletivas continuam em Atividades.
  if(data.rebootV2&&data.weeklyBoss){
    const b=data.weeklyBoss,phase=eventCenterPhase(b.startsAt,b.endsAt,now);
    const status=phase==='active'&&group?.boss?.mode==='completed'?'finished':phase;
    items.push({id:'weekly',phase:status,from:b.startsAt,to:b.endsAt,html:eventCenterCard({id:'weekly',icon:'👹',category:'Boss semanal',title:'Superboss 2.0',phase:status,startsAt:b.startsAt,endsAt:b.endsAt,description:'Sexta a sábado, combate compartilhado com o WhatsApp.',reward:'❤️ '+num(b.hp)+' HP • ⚔️ '+num(b.atk)+' ATK • Fundo '+money(b.cashPool),actions:'<button class="btn" data-go-page="boss">Ver Boss</button>'})});
  }
  const eventNames={xp:'XP do jogador',pet:'XP dos pets',dinheiro:'Bônus de dinheiro',corre:'Hora do Corre',sorte:'Sorte nas caixas',raid:'XP de Raid',drop:'Drops de Raid',fragmentos:'Fragmentos de Raid'};
  for(const e of data.ownerEvents||[]){
    const phase=eventCenterPhase(e.startsAt,e.endsAt,now);
    if(phase==='finished'||!Object.hasOwn(eventNames,e.type))continue;
    items.push({id:'owner-'+e.type,phase,from:e.startsAt,to:e.endsAt,html:eventCenterCard({id:'owner-'+e.type,icon:'⚡',category:'Bônus temporário',title:eventNames[e.type],phase,startsAt:e.startsAt,endsAt:e.endsAt,description:e.scope,reward:'Até '+num(e.multiplier)+'× • limites por jogador aplicados pelo servidor'})});
  }
  const bingo=ui.bingoV2;
  if(bingo?.enabled&&bingo.available){
    const phase=['completed','cancelled'].includes(bingo.phase)||Number(bingo.endAt)<=now?'finished':bingo.phase==='registration'||bingo.phase==='running'?'active':'finished';
    items.push({id:'bingo',phase,from:Number(bingo.startAt)||0,to:Number(bingo.endAt)||0,html:renderBingoV2Card()});
  }
  const order={active:0,upcoming:1,finished:2};
  items.sort((a,b)=>order[a.phase]-order[b.phase]||
    (a.phase==='upcoming'?a.from-b.from:a.phase==='active'?Number(a.to||Infinity)-Number(b.to||Infinity):Number(b.to||0)-Number(a.to||0)));
  const active=items.filter(e=>e.phase==='active'),upcoming=items.filter(e=>e.phase==='upcoming'),finished=items.filter(e=>e.phase==='finished');
  const tabs=[['active','Agora',active.length],...(data.natal?[['natal','🎄 Natal',null]]:[]),['upcoming','Agenda',upcoming.length],['finished','Histórico',null]];
  const tab=tabs.some(t=>t[0]===ui.eventTab)?ui.eventTab:'active';
  const rows=tab==='upcoming'?upcoming:tab==='finished'?finished:active;
  const empty=tab==='upcoming'?'Nenhum próximo evento confirmado.':tab==='finished'?'Nenhum evento encerrado disponível.':'Nenhum evento em andamento agora.';
  return '<div class="page-head event-center-heading"><div><p class="eyebrow">ALPHA RPG • EVENTOS</p><h2>Central de Eventos</h2><p>Eventos reais, agenda e recompensas. Horário de Brasília.</p></div><button class="btn" data-event-center-refresh '+(ui.eventCenterLoading?'disabled':'')+'>Atualizar</button></div>'+
    (ui.eventCenterError?'<div class="notice warn">'+esc(ui.eventCenterError)+' — tente atualizar.</div>':'')+
    (!ui.eventCenter?'<div class="notice">'+(ui.eventCenterLoading?'Carregando eventos…':'Atualize para consultar eventos.')+'</div>':'')+
    (data.natal&&tab!=='natal'?'<div class="natal-feature"><div><strong>🎄 Natal Alpha</strong><small>⭐ '+num(data.natal.stars)+' estrelas • '+num(data.natal.earnedToday)+'/'+num(data.natal.dailyLimit)+' hoje</small></div><button class="btn primary" data-event-tab="natal">Abrir Natal</button></div>':'')+
    '<div class="event-tabs" aria-label="Filtros de eventos">'+tabs.map(([id,label,count])=>'<button class="btn '+(tab===id?'primary':'')+'" aria-pressed="'+(tab===id)+'" data-event-tab="'+id+'">'+label+(count!==null?' · '+num(count):'')+'</button>').join('')+'</div>'+
    (tab==='natal'?renderNatalCard(data.natal):rows.length?'<div class="event-center-grid event-clean-grid">'+rows.map(e=>e.html).join('')+'</div>':'<div class="empty">'+empty+'</div>');
}

function renderActivities(){
  const d=ui.data, ex=ui.extras||{}, sleep=d.activities&&d.activities.sleep, carp=d.activities&&d.activities.carpinar;
  const missions=d.dailyMissions||[], exp=d.petExpeditions||[], plans=ex.carpinarPlans||[];
  return renderDoubleRewardEvent()+'<div class="page-head"><div><h2>Atividades</h2><p>Missões, dormir, carpinar, aventura e expedições dos pets.</p></div></div>'+
    '<div class="grid three">'+
      '<div class="card"><h3>😴 Dormir</h3><p>'+(sleep?'Ativo até '+new Date(Number(sleep.ends_at)*1000).toLocaleString('pt-BR'):'Você está acordado.')+'</p><button class="btn '+(sleep?'danger':'primary')+'" data-sleep="'+(sleep?'wake':'start')+'">'+(sleep?'Acordar':'Dormir')+'</button></div>'+
      '<div class="card"><h3>🌱 Carpinar</h3><p>'+(carp?'Ativo • termina em '+Math.ceil((Number(carp.ends_at)-Date.now()/1000)/60)+' min':'Escolha um dos planos reais abaixo.')+'</p>'+(carp?'<button class="btn danger" data-carpinar="leave">Sair</button>':'<div class="choice-row">'+plans.map(p=>'<button class="btn" data-carpinar-hours="'+Number(p.hours)+'">'+num(p.hours)+'h</button>').join('')+'</div>')+'</div>'+
      '<div class="card"><h3>🐾 Aventura Pet</h3><p>Usa o pet ativo e as regras reais.</p><button class="btn primary" data-pet-adventure>Aventura</button><div class="expedition-form"><select data-expedition-pet><option value="">Escolha o pet</option>'+collection().map(p=>'<option value="'+p.id+'">'+esc(p.name)+' • '+esc(petSpeciesName(p.species))+' • Lv.'+num(p.level)+'</option>').join('')+'</select><select data-expedition-hours><option value="2">2h</option><option value="4" selected>4h</option><option value="8">8h</option></select><button class="btn" data-pet-expedition>Enviar</button></div><button class="btn" data-pet-expedition-resolve>Verificar expedições</button></div>'+
    '</div>'+
    '<div class="section card"><div class="section-title"><h3>Missões diárias</h3><button class="btn good" data-missions-claim>Resgatar prontas</button></div>'+renderMissionList(missions)+'</div>'+
    '<div class="section card"><div class="section-title"><h3>Recompensas de nível</h3><button class="btn good" data-level-claim>Resgatar disponíveis</button></div>'+renderLevelRewards(ex.levelRewards,Number(d.profile&&d.profile.level||1),ex.claimedLevelRewards||[])+'</div>'+
    (currentGroup()?'<div class="section grid two"><div class="card">'+renderGroupMissionCard(ex)+'</div><div class="card">'+renderGroupEventCard(ex)+'</div></div>':'')+
    '<div class="section card"><div class="section-title"><h3>Expedições</h3><button class="btn good" data-pet-expedition-resolve>Verificar retornos</button></div>'+renderExpeditions(exp)+'</div>'+resultPanel();
}

function levelRewardItemLabel(id){
  const labels={
    pocao_m:'Poção Média',caixa_sorte:'Caixa da Sorte',energetico_pet:'Energético Pet',
    pocao_pet_rara:'Poção Pet Rara',caixa_rara:'Caixa Rara',pocao_g:'Poção Grande',
    caixa_epica:'Caixa Épica',elixir_supremo:'Elixir Supremo',pocao_pet_epica:'Poção Pet Épica',
    pocao_pet_suprema:'Poção Pet Suprema',chave_raid_40:'Chave Raid Lv.40',
    chave_raid_50:'Chave Raid Lv.50',pergaminho_reclassificacao:'Pergaminho de Reclassificação'
  };
  return labels[String(id||'')]||titleCase(String(id||'').replaceAll('_',' '));
}

function renderLevelRewards(rows,level,claimedMilestones){
  rows=rows||[];
  if(!rows.length) return '<div class="empty">Nenhuma recompensa de nível configurada.</div>';
  const claimedSet=new Set((Array.isArray(claimedMilestones)?claimedMilestones:[]).map(Number));
  return '<div class="level-rewards">'+rows.map(r=>{
    const milestone=Number(r.milestone||0);
    const unlocked=Number(level)>=milestone;
    const done=claimedSet.has(milestone);
    const items=(r.items||[]).map(i=>esc(levelRewardItemLabel(i.id))+' ×'+num(i.qty)).join(' • ');
    return '<div class="level-reward '+(done?'claimed':unlocked?'unlocked':'locked')+'"><div><span class="tag '+(done?'':unlocked?'good':'')+'">LV.'+num(milestone)+'</span><strong>'+money(r.cash||0)+'</strong><small>'+esc(items||'Somente dinheiro')+'</small></div><span class="reward-status">'+(done?'✓ Resgatado':unlocked?'🎁 Disponível':'🔒')+'</span></div>';
  }).join('')+'</div>';
}

function renderProgression(){
  const d=ui.data||{}, ex=ui.extras||{}, p=profile(), raw=d.profile||{};
  const streak=d.streak||{}, career=d.career||{}, achievements=d.achievements||[], missions=d.dailyMissions||[];
  const level=Number(raw.level||1), exp=Number(raw.exp||0);
  const claimedLevelRewards=ex.claimedLevelRewards||[];
  const nextExp=Math.max(1,Number(raw.exp_required??(level*100)));
  const careerXp=Number(career.career_xp||career.xp||0), shifts=Number(career.total_shifts||career.shifts||0);
  return '<div class="page-head"><div><h2>Progressão</h2><p>Equivale aos dados de !nivel, !streak, !carreira, !conquistas e !missoes.</p></div><span class="tag good">NÍVEL '+num(level)+'</span></div>'+
    '<div class="grid stats">'+
      statCard('NÍVEL',num(level),'EXP '+num(exp)+' / '+num(nextExp))+
      statCard('STREAK',num(streak.currentStreak||streak.current_streak||0)+' dias','Recorde '+num(streak.bestStreak||streak.best_streak||0))+
      statCard('CARREIRA XP',num(careerXp),num(shifts)+' turnos')+
      statCard('CONQUISTAS',num(achievements.length),'desbloqueadas')+
    '</div>'+
    '<div class="section grid two">'+
      '<div class="card"><div class="section-title"><h3>Perfil RPG</h3><small>Mesmo stats do WhatsApp</small></div><div class="list">'+
        '<div class="list-row"><span>❤️ HP</span><strong>'+profileNum(p.effective_hp||p.hp)+' / '+profileNum(p.effective_max_hp||p.max_hp)+'</strong></div>'+
        '<div class="list-row"><span>⚔️ ATK</span><strong>'+profileNum(p.effective_atk||p.atk)+'</strong></div>'+
        '<div class="list-row"><span>🛡️ DEF</span><strong>'+profileNum(p.effective_def||p.def)+'</strong></div>'+
        '<div class="list-row"><span>💨 SPD</span><strong>'+profileNum(p.effective_spd||p.spd)+'</strong></div>'+
        '<div class="list-row"><span>⚡ CRIT PvP (sem pet)</span><strong>'+profilePct(Number(p.pvp_crit??p.effective_crit??0)*100)+'</strong></div>'+
        '<div class="list-row"><span>🏆 Vitórias</span><strong>'+num(p.win||p.wins||0)+'</strong></div>'+
        '<div class="list-row"><span>💀 Derrotas</span><strong>'+num(p.loss||p.losses||0)+'</strong></div>'+
      '</div></div>'+
      '<div class="card"><div class="section-title"><h3>Equipamentos</h3><small>Níveis reais</small></div><div class="list">'+
        '<div class="list-row"><span>⚔️ Arma</span><strong>'+equipmentSlotText('weapons')+'</strong></div>'+
        '<div class="list-row"><span>🛡️ Armadura</span><strong>'+equipmentSlotText('armors')+'</strong></div>'+
        '<div class="list-row"><span>🥾 Botas</span><strong>'+equipmentSlotText('boots')+'</strong></div>'+
        '<div class="list-row"><span>🪖 Elmo</span><strong>'+equipmentSlotText('helmets')+'</strong></div>'+
        '<div class="list-row"><span>🛡️ Escudo</span><strong>'+equipmentSlotText('shields')+'</strong></div>'+
      '</div></div>'+
    '</div>'+
    '<div class="section grid two">'+
      '<div class="card"><div class="section-title"><h3>Conquistas</h3><small>'+achievements.length+'</small></div>'+(achievements.length?'<div class="list">'+achievements.map(a=>'<div class="list-row"><span>'+esc(a)+'</span><strong>✓</strong></div>').join('')+'</div>':'<div class="empty">Nenhuma conquista desbloqueada.</div>')+'</div>'+
      '<div class="card"><div class="section-title"><h3>Missões diárias</h3><button class="btn good" data-missions-claim>Resgatar prontas</button></div>'+renderMissionList(missions)+'</div>'+
    '</div>'+
    '<div class="section grid two">'+
      '<div class="card"><div class="section-title"><h3>Recompensas de nível</h3><button class="btn good" data-level-claim>Resgatar disponíveis</button></div>'+renderLevelRewards(ex.levelRewards,level,claimedLevelRewards)+'</div>'+
      '<div class="card"><div class="section-title"><h3>Cooldowns</h3><small>Servidor</small></div>'+renderCooldowns()+'</div>'+
    '</div>'+resultPanel();
}

function leaderboardBlock(title,rows,valueFn){
  return '<div class="card"><div class="section-title"><h3>'+esc(title)+'</h3></div><div class="list">'+((rows||[]).length?(rows||[]).map((x,i)=>'<div class="list-row"><span>#'+(i+1)+' '+esc(x.push_name||x.name||'Jogador')+'</span><strong>'+esc(valueFn(x))+'</strong></div>').join(''):'<div class="empty">Sem dados.</div>')+'</div></div>';
}
function renderRankings(){
  const ex=ui.extras||{}, l=ex.leaderboards||{};
  return '<div class="page-head"><div><h2>Rankings</h2><p>Economia, RPG, pets, patrimônio e atividade do mesmo Neon.</p></div><span class="tag">Seu rank ECO #'+num(ex.ranks&&ex.ranks.economyRank)+' • RPG #'+num(ex.ranks&&ex.ranks.combatRank)+'</span></div>'+
    '<div class="grid two">'+
      leaderboardBlock('💰 Economia',l.economy,x=>money(x.total))+
      leaderboardBlock('⚔️ Combate',l.combat,x=>num(x.score)+' pts')+
      leaderboardBlock('🐾 Pets',l.pets,x=>'Lv.'+num(x.level)+' • '+num(x.power)+' poder')+
      leaderboardBlock('🏛️ Patrimônio',l.patrimony,x=>money(x.total||x.patrimony))+
      leaderboardBlock('💬 Atividade do grupo',l.activity,x=>num(x.messages)+' msgs')+
    '</div>';
}

function renderPatrimonySummary(p){
  p=p||{};
  const parts=[
    ['💵 Carteira',p.cash],['🏦 Banco',p.bank],['🎒 Inventário',p.inventory_value],
    ['🚗 Carros',p.cars_value],['🏍️ Motos/Bikes',p.motorcycles_value],
    ['🏢 Negócios',p.businesses_value],['🏠 Imóvel',p.home_value]
  ];
  return '<div class="grid two patrimony-grid">'+parts.map(x=>'<div class="list-row"><span>'+x[0]+'</span><strong>'+money(x[1])+'</strong></div>').join('')+'</div>'+
    '<div class="patrimony-total"><span>Patrimônio total</span><strong>'+money(p.total)+'</strong></div>';
}
function renderGarageCard(x,kind){
  const isCar=kind==='car';
  return '<div class="card catalog-card"><h3>'+(isCar?'🚗 ':'🏍️ ')+esc(x.name||x.car_name||x.motorcycle_name||x.car_id||x.motorcycle_id)+'</h3>'+
    '<p>Valor de referência: <strong>'+money(x.price||x.price_paid||0)+'</strong></p>'+
    (x.price_paid?'<small>Pago: '+money(x.price_paid)+'</small>':'')+
    '<div class="pet-actions"><button class="btn danger" '+(isCar?'data-car-sell="'+esc(x.id||x.car_id)+'"':'data-moto-sell="'+esc(x.id||x.motorcycle_id)+'"')+'>Vender</button></div></div>';
}
function renderCltStatus(clt){
  const drivers=(clt&&clt.drivers)||[];
  if(!drivers.length) return '<div class="empty">Nenhum motorista CLT contratado.</div>';
  return '<div class="grid cards">'+drivers.map(d=>{
    const t=d.type||{}, car=d.car||null;
    return '<div class="card compact-card"><div class="tag-row"><span class="tag '+(d.active?'good':'')+'">'+(d.active?'EM TURNO':d.finished?'PRONTO PARA COLETAR':'DISPONÍVEL')+'</span><span class="tag">Slot '+num(d.slot||0)+'</span></div>'+
      '<h3>🚕 '+esc(t.name||d.driver_type||'Motorista')+'</h3>'+
      '<p>'+(car?'Carro: '+esc(car.name):'Sem carro alocado')+'</p>'+
      '<p>💰 Acumulado: <strong>'+money(d.accrued||0)+'</strong>'+(d.active?' • ⏳ '+Math.ceil(Number(d.remaining||0)/60)+' min':'')+'</p></div>';
  }).join('')+'</div>';
}
function incomingRelationshipProposals(data=ui.data){
  return Array.isArray(data?.relationshipProposals?.incoming)?data.relationshipProposals.incoming:[];
}
function outgoingRelationshipProposals(data=ui.data){
  return Array.isArray(data?.relationshipProposals?.outgoing)?data.relationshipProposals.outgoing:[];
}
function relationshipProposalPanel(){
  const incoming=incomingRelationshipProposals();
  if(!incoming.length) return '';
  return '<div class="section card relationship-alert"><div class="section-title"><h3>💍 Pedido de casamento</h3><small>'+incoming.length+' pendente(s)</small></div>'+
    incoming.map(p=>'<div class="relationship-request"><div><strong>'+esc(p.from_name||'Jogador')+' te pediu em casamento.</strong><small>Você pode aceitar ou recusar diretamente pelo web.</small></div>'+
      '<div class="hero-actions"><button class="btn good" data-relationship-accept-pending="'+esc(p.from_jid)+'">💍 Aceitar</button><button class="btn danger" data-relationship-reject-pending="'+esc(p.from_jid)+'">Recusar</button></div></div>').join('')+
    '</div>';
}
function renderRelationship(rel){
  if(!rel){
    const outgoing=outgoingRelationshipProposals();
    return '<div class="empty">Nenhum relacionamento ativo.</div>'+
      (outgoing.length?'<div class="notice">💌 Pedido enviado para <strong>'+esc(outgoing[0].to_name||'Jogador')+'</strong>. Aguardando resposta.</div>':'');
  }
  return '<div class="relationship-card"><div><small>PARCEIRO(A)</small><strong>💍 '+esc(rel.partner_name||'Jogador')+'</strong></div>'+
    '<div><small>STATUS</small><strong>Casados</strong></div></div>';
}
function renderClanSummary(clan){
  if(!clan) return '<div class="empty">Você ainda não faz parte de um clã.</div>';
  return '<div class="grid stats">'+
    statCard('NÍVEL',num(clan.level||1),'clã')+
    statCard('MEMBROS',num(clan.members||0),'jogadores')+
    statCard('XP',num(clan.xp||0),'progressão')+
    statCard('COFRE',money(clan.treasury||0),'tesouraria')+
  '</div><p class="muted">Seu cargo: <strong>'+esc(clan.role==='leader'?'Líder':'Membro')+'</strong></p>';
}

function renderClanLevelProgress(clan){
  if(!clan)return '';
  // Mirrors progression.js: each donated real adds 1 clan XP, 25,000 XP per level.
  // Clan-level combat bonuses are not implemented; fortress bonuses are separate.
  const xp=Math.max(0,Math.floor(Number(clan.xp)||0));
  const level=1+Math.floor(xp/25000),next=level+1;
  const remaining=level*25000-xp;
  const percent=Math.floor((xp%25000)/25000*100);
  const rows=Array.from({length:50},(_,i)=>i+1).map(lv=>
    '<div class="list-row"><div><strong>Nível '+num(lv)+'</strong><small>'+ (lv===1?'Nível inicial':money(25000)+' em novas doações')+'</small></div><div><strong>'+num((lv-1)*25000)+' XP</strong><small>'+(lv===level?'Nível atual':lv<level?'Alcançado':'XP acumulado necessário')+'</small></div></div>'
  ).join('');
  return '<div class="section card"><div class="section-title"><h3>🛡️ Progressão e bônus do clã</h3><span class="tag">Lv. '+num(level)+'</span></div>'+
    '<p>O nível do clã ainda não concede bônus de EXP ou dano. As melhorias de Muralhas, Arsenal e Defesas são específicas da Guerra de Clãs e aparecem no painel da fortaleza abaixo.</p>'+
    '<div class="grid stats">'+statCard('EXP EXTRA','0%','por nível do clã')+statCard('DANO EXTRA','0%','por nível do clã')+
    statCard('PRÓXIMO NÍVEL',num(next),num(level*25000)+' XP acumulado')+statCard('FALTA DOAR',money(remaining),'1 real = 1 XP do clã')+'</div>'+
    '<p class="muted">Progresso para o próximo nível: '+num(percent)+'% • '+num(xp%25000)+' / 25.000 XP</p>'+
    '<progress aria-label="Progresso do nível do clã" value="'+percent+'" max="100" style="width:100%"></progress>'+
    '<details class="section"><summary>Ver tabela de evolução — níveis 1 a 50</summary><p class="muted">Valores acumulados de XP; cada nível exige mais R$ 25.000 em doações. A tabela termina no nível 50 apenas para consulta, não é um limite do jogo.</p><div class="list">'+rows+'</div></details></div>';
}

function renderClanList(clans){
  if(!clans.length) return '<div class="empty">Nenhum clã cadastrado.</div>';
  return '<div class="list">'+clans.map((x,i)=>'<div class="list-row"><div><strong>#'+(i+1)+' '+esc(x.name||'Clã')+'</strong><small>Lv.'+num(x.level||1)+' • '+num(x.members||0)+' membros • '+num(x.xp||0)+' XP</small></div><strong>'+money(x.treasury||0)+'</strong></div>').join('')+'</div>';
}

function renderEconomy(){
  const d=ui.data, p=d.profile||{}, businesses=d.businesses||[], cars=d.cars||[], bikes=d.motorcycles||[];
  const catalog=ui.catalog||{}, house=d.home, clt=d.cltUber||{};
  return '<div class="page-head"><div><h2>Economia</h2><p>Patrimônio e operações usam as mesmas tabelas e rotinas do bot.</p></div><span class="tag good">'+money(Number(p.cash||0)+Number(p.bank||0))+'</span></div>'+
    '<div class="grid stats">'+statCard('CARTEIRA',money(p.cash),'disponível')+statCard('BANCO',money(p.bank),'saldo')+statCard('CARROS',cars.length,'garagem')+statCard('MOTOS / BIKE',bikes.length,'entregas')+'</div>'+
    '<div class="section grid two">'+
      '<div class="card"><div class="section-title"><h3>Ações rápidas</h3><small>Mesmas rotinas do WhatsApp</small></div><div class="hero-actions"><button class="btn good" data-action="all">⚡ Rotina completa</button><button class="btn primary" data-action="work">💼 Trabalhar</button><button class="btn" data-action="uber">🚗 Uber</button><button class="btn" data-action="ifood">🛵 iFood</button><button class="btn good" data-action="business.collect">🏢 Coletar negócios</button></div><div class="bank-quick"><div><label>Movimentar dinheiro</label><input class="bank-input" data-bank-amount inputmode="numeric" type="number" min="1" placeholder="Digite o valor"></div><div class="hero-actions"><button class="btn" data-deposit>🏦 Depositar</button><button class="btn" data-deposit-all>Depositar tudo</button><button class="btn" data-withdraw>💵 Sacar</button><button class="btn" data-withdraw-all>💸 Sacar tudo</button></div></div></div>'+
      '<div class="card"><div class="section-title"><h3>Patrimônio</h3><small>Mesmo cálculo do !patrimonio</small></div>'+renderPatrimonySummary(d.patrimony)+'</div>'+
    '</div>'+
    '<div class="section"><div class="section-title"><h3>Casa</h3><small>'+(house?esc(house.house_id||house.id||house.name):'Sem casa')+'</small></div><div class="grid cards">'+(catalog.houses||[]).map(x=>'<div class="card catalog-card"><h3>🏠 '+esc(x.name)+'</h3><p>'+money(x.price)+'</p><button class="btn primary" data-house-buy="'+esc(x.id)+'">Comprar</button></div>').join('')+'</div></div>'+
    '<div class="section"><div class="section-title"><h3>Garagem</h3><small>'+cars.length+' veículos</small></div><div class="grid cards">'+(cars.length?cars.map(x=>renderGarageCard(x,'car')).join(''):'<div class="empty">Garagem vazia.</div>')+'</div><div class="grid cards section">'+(catalog.cars||[]).map(x=>'<div class="card catalog-card"><h3>🚘 '+esc(x.name)+'</h3><p>'+money(x.price)+'</p><button class="btn primary" data-car-buy="'+esc(x.id)+'">Comprar</button></div>').join('')+'</div></div>'+
    '<div class="section"><div class="section-title"><h3>Motos e bicicletas</h3><small>'+bikes.length+' na garagem</small></div><div class="grid cards">'+(bikes.length?bikes.map(x=>renderGarageCard(x,'moto')).join(''):'<div class="empty">Nenhuma moto/bike.</div>')+'</div><div class="grid cards section">'+(catalog.motorcycles||[]).map(x=>'<div class="card catalog-card"><h3>🛵 '+esc(x.name)+'</h3><p>'+money(x.price)+'</p><button class="btn primary" data-moto-buy="'+esc(x.id)+'">Comprar</button></div>').join('')+'</div></div>'+
    '<div class="section"><div class="section-title"><h3>Meus negócios</h3><small>'+businesses.length+'</small></div><div class="grid cards">'+(businesses.length?businesses.map(b=>'<div class="card biz-card"><h3>'+esc(b.name||b.business_id)+'</h3><p>Lv.'+num(b.level||1)+'</p><button class="btn" data-business-upgrade="'+esc(b.business_id||b.id)+'" data-business-target-level="'+num(Number(b.level||1)+1)+'"'+(Number(b.level||1)>=5?' disabled':'')+'>Upar</button></div>').join(''):'<div class="empty">Você ainda não possui negócios.</div>')+'</div><div class="grid cards section">'+(catalog.businesses||[]).map(x=>'<div class="card catalog-card"><h3>🏢 '+esc(x.name)+'</h3><p>'+money(x.price)+' • '+money(x.profitHour)+'/h</p><button class="btn primary" data-business-buy="'+esc(x.id)+'">Comprar</button></div>').join('')+'</div></div>'+
    '<div class="section card"><div class="section-title"><h3>Central Uber CLT</h3><small>Mesmo estado do !centraluber</small></div>'+renderCltStatus(clt)+'<div class="hero-actions section"><button class="btn" data-clt-hire>Contratar motorista</button><button class="btn primary" data-clt-start>Iniciar turno</button><button class="btn good" data-action="cltUber.collect">Coletar</button></div></div>'+
    '<div class="section card"><div class="section-title"><h3>Extrato recente</h3><small>Últimas 20 movimentações do mesmo jogador</small></div>'+renderTransactions(20)+'</div>'+resultPanel();
}
function renderLoans(){
  const loans=ui.data.loans||{}, borrowed=loans.borrowed||[], lent=loans.lent||[], credit=loans.credit||ui.extras&&ui.extras.loanCredit||{};
  const incoming=borrowed.filter(x=>x.status==='pending');
  const active=borrowed.filter(x=>x.status==='active');
  return '<div class="page-head"><div><h2>Empréstimos</h2><p>Propostas, dívida ativa e crédito vêm diretamente de player_loans.</p></div><span class="tag">Limite '+money(credit.creditLimit||credit.limit||0)+'</span></div>'+
    '<div class="grid stats">'+statCard('CRÉDITO',money(credit.creditLimit||credit.limit||0),'limite calculado')+statCard('PENDENTES',incoming.length,'propostas recebidas')+statCard('ATIVOS',active.length,'dívidas')+statCard('EMPRESTADOS',lent.length,'ofertas suas')+'</div>'+
    '<div class="section"><div class="section-title"><h3>Propostas recebidas</h3><small>'+incoming.length+'</small></div><div class="grid cards">'+
      (incoming.length?incoming.map(x=>'<div class="card"><h3>'+money(x.amount)+' de '+esc(x.lender_name||'Jogador')+'</h3><p>Oferta #'+x.id+' • expira conforme a regra do bot.</p><div class="pet-actions"><button class="btn good" data-loan-accept="'+x.id+'">Aceitar</button><button class="btn danger" data-loan-reject="'+x.id+'">Recusar</button></div></div>').join(''):'<div class="empty">Nenhuma proposta pendente.</div>')+
    '</div></div>'+
    '<div class="section"><div class="section-title"><h3>Dívidas ativas</h3><small>'+active.length+'</small></div><div class="grid cards">'+
      (active.length?active.map(x=>'<div class="card"><h3>'+money(x.principal||x.amount)+'</h3><p>Credor: '+esc(x.lender_name||'Jogador')+' • saldo/juros calculados pelo servidor.</p><button class="btn good" data-loan-pay="total">Pagar total</button></div>').join(''):'<div class="empty">Nenhuma dívida ativa.</div>')+
    '</div></div>'+
    '<div class="section"><div class="section-title"><h3>Ofertas / empréstimos concedidos</h3><small>'+lent.length+'</small></div><div class="list">'+
      (lent.length?lent.map(x=>'<div class="list-row"><span>'+esc(x.borrower_name||'Jogador')+' • '+esc(loanStatusLabel(x.status))+'</span><strong>'+money(x.amount||x.principal)+'</strong></div>').join(''):'<div class="empty">Nenhum empréstimo concedido.</div>')+
    '</div></div>'+resultPanel();
}


function lootRewardIsPotion(item){
  const id=String(item?.itemId||'').toLowerCase();
  return id==='pocao_p'||id==='pocao_m'||id==='pocao_g'||id==='elixir_supremo'||id.startsWith('pocao_pet_')||id==='energetico_pet';
}
function lootSafeSellQty(item){
  // Only items from the current opening are candidates. Respect all existing
  // equipped, bound, forged and already upgraded copies in the inventory.
  if(!item || !item.itemId) return 0;
  if(['legendary','event'].includes(String(item.rarity||'').toLowerCase()) || String(item.itemId).startsWith('insignia_')) return 0;
  const inv=(ui.data?.inventory||[]).find(r=>r.item_id===item.itemId);
  if(!inv || inv.sellable===false || ['legendary','event'].includes(String(inv.rarity||'').toLowerCase()))return 0;
  const stock=Math.max(0,Number(inv.quantity||0));
  const reserved=Math.max(0,(inv.upgrade_distribution||[]).reduce((n,c)=>
    n+((Number(c.level||1)>1||Number(c.stars||1)>1)?Number(c.quantity||0):0),0));
  const regular=Number(inv.regular_sellable_quantity??inv.sellable_quantity??0);
  const keep=Math.max(reserved,inv.equipped?1:0,Number(inv.bound_quantity||0),Math.max(0,stock-regular));
  return Math.max(0,Math.min(Number(item.qty||0),stock-keep,regular));
}
function lootSellCandidates(){
  const items=Array.isArray(ui.lootReveal?.items)?ui.lootReveal.items:[];
  return items.map(it=>({...it,qty:lootSafeSellQty(it)})).filter(it=>it.qty>0);
}
function removeSoldLootEntries(sold){
  const rows=Array.isArray(ui.lootReveal?.items)?ui.lootReveal.items:[];
  for(const line of sold||[]){
    const row=rows.find(x=>x.itemId===line.itemId);
    if(!row)continue;
    row.qty=Math.max(0,Number(row.qty||0)-Number(line.qty||0));
  }
  ui.lootReveal.items=rows.filter(x=>Number(x.qty||0)>0);
}
function setLootReveal(value){
  ui.lootReveal=value||null;
  document.body.classList.toggle('loot-open',Boolean(ui.lootReveal));
}
async function openLootBoxUI(boxId,qty,all=false){
  if(ui.lootSaleBusy)return;
  ui.lootSaleBusy=true;
  toast('✨ Abrindo caixa...');
  try{
    const body=all?{boxId,qty,all:true,requestKey:crypto.randomUUID()}:{boxId,qty};
    const result=await doAction('item.box.open',body,{quiet:true});
    setLootReveal(result);
  }catch(err){
    toast('❌ Abertura não concluída: '+err.message);
    await sync(true,true).catch(()=>null);
  }finally{
    ui.lootSaleBusy=false;
    render();
  }
}
async function sellLootSelection(selections){
  if(ui.lootSaleBusy || !ui.lootReveal || !selections.length)return;
  ui.lootSaleBusy=true;
  render();
  try{
    const result=await doAction('item.sellBatch',{selections},{quiet:true});
    removeSoldLootEntries(result.sold);
    ui.lootReveal.lastSale=result;
    toast('💰 '+Number(result.totalUnits||0)+' item(ns) vendido(s) • '+money(result.total||0));
  }catch(err){
    toast('❌ Venda não concluída: '+err.message);
  }finally{
    ui.lootSaleBusy=false;
    render();
  }
}
function lootRevealModal(){
  const r=ui.lootReveal;
  if(!r) return '';
  const items=Array.isArray(r.items)?r.items:[];
  const candidates=lootSellCandidates();
  const totalCandidates=candidates.reduce((n,x)=>n+x.qty,0);
  const estimatedValue=candidates.reduce((n,x)=>n+x.qty*Number(x.sellUnit||0),0);
  const disabled=ui.lootSaleBusy?' disabled aria-disabled="true"':'';
  const utility=[];
  if(Number(r.cash||0)>0) utility.push('<div class="loot-auto"><span>💰 Dinheiro</span><strong>+'+money(r.cash)+'</strong><small>creditado automaticamente</small></div>');
  if(Number(r.exp||0)>0) utility.push('<div class="loot-auto"><span>⭐ EXP</span><strong>+'+num(r.exp)+'</strong><small>aplicado automaticamente</small></div>');
  const rewards=items.map(it=>{
    const potion=lootRewardIsPotion(it);
    const qty=lootSafeSellQty(it);
    const art=itemArtMarkup({itemId:it.itemId,name:it.name,rarity:it.rarity,category:potion?'consumable':''});
    return '<div class="loot-reward '+rarityClass(it.rarity)+'">'+art+
      '<div class="loot-reward-copy"><div class="tag-row"><span class="tag '+esc(it.rarity)+'">'+esc(rarityLabel(it.rarity))+'</span><span class="tag">x'+num(it.qty||1)+'</span></div>'+
      '<h3>'+esc(it.name||it.itemId)+'</h3>'+
      '<p>'+(String(it.rarity)==='legendary'?'🌟 Lendário protegido.':qty>0?'📦 Recompensa creditada; escolha guardar ou vender.':potion?'🧪 Consumível guardado no inventário.':'🔒 Item protegido ou indisponível para venda.')+'</p>'+
      '</div><div class="loot-actions">'+
      (qty>0?'<button class="btn danger" data-loot-sell="'+esc(it.itemId)+'" data-loot-sell-qty="'+qty+'"'+disabled+'>Vender '+qty+' • '+money(Number(it.sellUnit||0)*qty)+'</button>':'')+
      '<button class="btn good" data-loot-keep'+disabled+'>Guardar</button>'+
      '</div></div>';
  }).join('');
  const empty=!items.length&&!utility.length?'<div class="empty">Nenhum item pendente nesta abertura.</div>':'';
  const sale=r.lastSale?'<div class="notice good loot-sale-summary">✅ Última venda desta abertura: '+num(r.lastSale.totalUnits||0)+' item(ns) • '+money(r.lastSale.total||0)+'</div>':'';
  return '<div class="loot-overlay" data-loot-close>'+
    '<section class="loot-modal" role="dialog" aria-modal="true" aria-label="Recompensa da caixa" onclick="event.stopPropagation()">'+
      '<div class="loot-burst">✨</div>'+
      '<p class="eyebrow">RECOMPENSA DA CAIXA</p>'+
      '<h2>Você ganhou!</h2>'+
      '<p class="muted">'+esc(r.boxName||'Caixa')+' • '+num(r.opened||1)+' aberta(s)</p>'+
      (utility.length?'<div class="loot-utility">'+utility.join('')+'</div>':'')+
      '<div class="loot-batch-panel"><p>As recompensas já foram creditadas ao inventário. Você decide quais vender. Lendários, insígnias e cópias protegidas ficam guardados. Consumíveis vendáveis também podem ser incluídos.</p>'+
      (totalCandidates?'<button class="btn danger loot-batch-button" data-loot-sell-batch'+disabled+'>💰 Vender '+totalCandidates+' item(ns) exceto lendários • '+money(estimatedValue)+'</button>':'<span class="tag">Nenhuma recompensa elegível para venda em lote</span>')+
      '</div>'+
      '<div class="loot-rewards">'+rewards+'</div>'+empty+sale+
      '<button class="btn primary loot-close-main" data-loot-keep'+disabled+'>Guardar restantes e continuar</button>'+
    '</section></div>';
}

function pageSceneKey(page){
  return ({
    character:'bg-arena',
    pets:'bg-abilities',
    inventory:'bg-inventory',
    shop:'bg-shop',
    raids:'bg-raid',
    boss:'bg-boss',
    events:'bg-raid',
    duels:'bg-arena',
    social:'bg-arena',
    games:'bg-abilities',
    progression:'bg-abilities'
  })[page]||null;
}
function pageScene(page){
  const key=pageSceneKey(page);
  return key?'<div class="page-visual-scene">'+artSprite(key,'page-scene-art','Cenário '+page)+'</div>':'';
}

function render(){
  if(!ui.data || !ui.catalog) return;
  renderNav(); renderHeader();
  const renderers={home:renderHome,racing:()=>renderRacing(ui),character:renderCharacter,pets:renderPets,inventory:renderInventory,shop:renderShop,contracts:renderContracts,raids:renderRaids,boss:renderBoss,events:renderEvents,auction:renderAuction,duels:renderDuels,social:renderSocial,market:renderMarket,clan:renderClan,games:renderGames,activities:renderActivities,progression:renderProgression,rankings:renderRankings,economy:renderEconomy,loans:renderLoans};
  $('#content').innerHTML=pageScene(ui.page)+relationshipProposalPanel()+(renderers[ui.page]||renderHome)()+lootRevealModal();
  bind();
  if(ui.page==='inventory' && Number(ui.inventoryTabsScrollLeft)>0){
    requestAnimationFrame(()=>{
      const tabs=document.querySelector('.inventory-tabs');
      if(tabs) tabs.scrollLeft=Number(ui.inventoryTabsScrollLeft||0);
    });
  }
}

function bind(){
  document.querySelectorAll('[data-natal-tab]').forEach(x=>x.onclick=()=>{ui.natalTab=x.dataset.natalTab;render();});
  document.querySelectorAll('[data-event-tab]').forEach(x=>x.onclick=()=>{ui.eventTab=x.dataset.eventTab;render();});
  document.querySelectorAll('[data-natal-buy]').forEach(x=>x.onclick=()=>natalWebAction('buy',x.dataset.natalBuy));
  document.querySelectorAll('[data-natal-activate]').forEach(x=>x.onclick=()=>natalWebAction('activate',x.dataset.natalActivate));
  if(ui.page==='racing')bindRacing(ui,{action:racingAction,refresh:loadRacing,render});
  if(ui.page==='clan')bindClanSiegePreview(ui,{render,submit:submitSiege,refresh:loadSiege});
  document.querySelectorAll('[data-bingo-v2-refresh]').forEach(x=>x.onclick=()=>loadBingoV2());
  document.querySelectorAll('[data-bingo-v2-buy]').forEach(x=>x.onclick=()=>buyBingoV2Web());
  document.querySelectorAll('[data-auction-refresh]').forEach(x=>x.onclick=()=>loadAuction());
  document.querySelectorAll('[data-auction-amount]').forEach(x=>x.oninput=()=>{ui.auctionAmount=x.value;});
  document.querySelectorAll('[data-auction-increment]').forEach(x=>x.onclick=()=>auctionBid('+'+String(ui.auction?.step||100000)));
  document.querySelectorAll('[data-auction-form]').forEach(x=>x.onsubmit=e=>{
    e.preventDefault();
    const value=String(x.querySelector('[data-auction-amount]')?.value||'').trim();
    if(!/^\d+$/.test(value)||Number(value)<Number(ui.auction?.nextMinimum||0))return toast('Informe um lance igual ou superior ao mínimo.');
    void auctionBid(value);
  });
  document.querySelectorAll('[data-resync]').forEach(x=>x.onclick=()=>sync(false,true));
  document.querySelectorAll('[data-character-select]').forEach(x=>x.onclick=async()=>{
    const choice=String(x.dataset.characterSelect||'');
    if(choice==='__class__'){await doAction('hero.class',{},{success:'🧙 Classe original restaurada.'});return;}
    if(choice.startsWith('pecado_')){await doAction('hero.select',{heroId:choice},{success:'🌈 Herói selecionado.'});return;}
    ui.characterId=choice;
    localStorage.setItem(CHARACTER_KEY,choice);
    await doAction('character.select',{classId:choice},{success:'🧙 Classe aplicada.'});
  });
  document.querySelectorAll('[data-go-page]').forEach(x=>x.onclick=()=>openWebPage(x.dataset.goPage));
  document.querySelectorAll('[data-action]').forEach(x=>x.onclick=()=>doAction(x.dataset.action,{},{}));
  document.querySelectorAll('[data-inventory-section]').forEach(x=>x.onclick=()=>{
    ui.inventoryTabsScrollLeft=x.closest('.inventory-tabs')?.scrollLeft||0;
    ui.inventorySection=x.dataset.inventorySection;
    if(ui.inventorySection==='stones'){ui.inventoryStoneItem='';ui.inventorySearch='';ui.enchantQuote=null;ui.enchantError='';}
    if(ui.inventorySection==='forge'){ui.inventorySearch='';loadForgeOptions();return;}
    if(ui.inventorySection==='equipment'&&!EQUIPMENT_GROUP_KEYS.has(ui.inventoryTab)) ui.inventoryTab='weapons';
    render();
  });
  document.querySelectorAll('[data-equipment-slot]').forEach(x=>x.onclick=()=>{
    ui.inventorySection='equipment';
    ui.inventoryTab=x.dataset.equipmentSlot;
    render();
    document.querySelector('.inventory-group')?.scrollIntoView({block:'start',behavior:'smooth'});
  });
  document.querySelectorAll('#inventory-search').forEach(x=>x.oninput=()=>{
    const caret=x.selectionStart,scrollY=window.scrollY;
    ui.inventorySearch=x.value;
    const query=ui.inventorySearch.trim().normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
    if(query&&ui.inventorySection!=='stones'&&ui.inventorySection!=='forge'){
      const matches=(ui.data.inventory||[]).filter(i=>String(i.name||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().includes(query));
      if(matches.length&&!matches.some(i=>inventoryBucket(i)===ui.inventoryTab)){
        ui.inventoryTab=inventoryBucket(matches[0]);
        ui.inventorySection=EQUIPMENT_GROUP_KEYS.has(ui.inventoryTab)?'equipment':ui.inventoryTab;
      }
    }
    render();
    const next=document.querySelector('#inventory-search');
    if(next){next.focus();next.setSelectionRange(caret,caret);}
    window.scrollTo({top:scrollY,left:0,behavior:'auto'});
  });
  document.querySelectorAll('[data-forge-refresh]').forEach(x=>x.onclick=()=>loadForgeOptions());
  document.querySelectorAll('[data-forge-item]').forEach(x=>x.onclick=()=>forgeFromInventory(x.dataset.forgeItem));
  document.querySelectorAll('#stone-equipment-select').forEach(x=>x.onchange=()=>{ui.inventorySearch='';ui.inventoryStoneItem=x.value;ui.enchantQuote=null;ui.enchantError='';if(x.value)loadEnchantQuote(x.value);else render();});
  document.querySelectorAll('[data-enchant-quote]').forEach(x=>x.onclick=()=>loadEnchantQuote(x.dataset.enchantQuote));
  document.querySelectorAll('[data-enchant-apply]').forEach(x=>x.onclick=()=>confirmEnchantOption(Number(x.dataset.enchantApply)));
  document.querySelectorAll('[data-stone-remove]').forEach(x=>x.onclick=async()=>{
    const r=(ui.data.appliedStoneUpgrades||[])[Number(x.dataset.stoneRemove)];
    if(!r?.snapshot||ui.enchantBusy||ui.enchantLoading||x.disabled)return;
    if(!Number.isInteger(r.removalFee)||!r.removalFee){toast('Atualize o inventário.');return;}
    if(!confirm('Remover '+r.stoneName+' Lv.'+r.level+' de '+r.itemName+'?\nTaxa: '+money(r.removalFee)+'\nA pedra retorna ao estoque mantendo seu nível; o slot será liberado.'))return;
    const token=ui.token;ui.enchantBusy=true;ui.inventoryStoneItem=r.itemId;ui.enchantQuote=null;ui.enchantError='';render();
    try{
      await doAction('stone.remove',{itemId:r.itemId,stoneId:r.stoneId,index:r.index,level:r.level,levels:r.levels,snapshot:r.snapshot,token:crypto.randomUUID(),confirmReturn:true,fee:r.removalFee},{success:'💎 Pedra removida e devolvida. Slot liberado.'});
    }catch(e){if(ui.token===token)await sync(true,true).catch(()=>null);}
    finally{if(ui.token===token){ui.enchantBusy=false;render();if(ui.page==='inventory'&&ui.inventorySection==='stones')await loadEnchantQuote(r.itemId);}}
  });
  document.querySelectorAll('[data-stone-item]').forEach(x=>x.onclick=()=>{ui.inventorySection='stones';ui.inventorySearch='';ui.inventoryStoneItem=x.dataset.stoneItem;ui.enchantQuote=null;ui.enchantError='';loadEnchantQuote(x.dataset.stoneItem);document.querySelector('.stone-panel')?.scrollIntoView({block:'start',behavior:'smooth'});});
  document.querySelectorAll('[data-inventory-tab]').forEach(x=>x.onclick=()=>{
    const tabs=document.querySelector('.inventory-tabs');
    const keepX=tabs?tabs.scrollLeft:Number(ui.inventoryTabsScrollLeft||0);
    const keepY=window.scrollY;
    ui.inventoryTabsScrollLeft=keepX;
    ui.inventorySection='equipment';
    ui.inventoryTab=x.dataset.inventoryTab;
    render();
    requestAnimationFrame(()=>{
      const next=document.querySelector('.inventory-tabs');
      if(next) next.scrollLeft=keepX;
      window.scrollTo({top:keepY,left:0,behavior:'auto'});
    });
  });
  document.querySelectorAll('.inventory-tabs').forEach(tabs=>tabs.addEventListener('scroll',()=>{ui.inventoryTabsScrollLeft=tabs.scrollLeft;},{passive:true}));
  document.querySelectorAll('[data-contract-accept]').forEach(x=>x.onclick=async()=>{x.disabled=true;try{await doAction('contract.accept',{number:Number(x.dataset.contractAccept)},{success:'📜 Contrato aceito.'});await loadContracts();render();}catch{render();}});
  document.querySelectorAll('[data-contract-claim]').forEach(x=>x.onclick=async()=>{x.disabled=true;try{await doAction('contract.claim',{}, {success:'🎁 Contrato resgatado.'});await loadContracts();render();}catch{render();}});
  document.querySelectorAll('[data-pet-tab]').forEach(x=>x.onclick=()=>{
    ui.petTab=x.dataset.petTab==='raid'?'raid':'owned';
    render();
    window.scrollTo({top:0,behavior:'auto'});
  });
  // A custom accessible picker replaces the native Android select menu.
  document.querySelectorAll('[data-team-picker-open]').forEach(x=>x.onclick=()=>{
    ui.petTeamPickerSlot=Number(x.dataset.teamPickerOpen);
    ui.petTeamPickerQuery='';
    ui.petTeamPickerFilter='all';
    const y=window.scrollY;
    render();window.scrollTo(0,y);
    document.querySelector('[data-pet-picker-search]')?.focus();
  });
  const pickerOverlay=document.querySelector('[data-pet-picker-overlay]');
  if(pickerOverlay){
    const updateList=()=>{
      const list=pickerOverlay.querySelector('[data-pet-picker-results]');
      if(list) list.innerHTML=petTeamPickerRows();
      pickerOverlay.querySelectorAll('[data-pet-picker-filter]').forEach(btn=>{
        btn.classList.toggle('active',btn.dataset.petPickerFilter===ui.petTeamPickerFilter);
      });
    };
    pickerOverlay.onclick=event=>{
      const close=event.target.closest('[data-pet-picker-close]');
      if(close||event.target===pickerOverlay){
        ui.petTeamPickerSlot=0;render();return;
      }
      const filter=event.target.closest('[data-pet-picker-filter]');
      if(filter){ui.petTeamPickerFilter=filter.dataset.petPickerFilter;updateList();return;}
      const empty=event.target.closest('[data-pet-picker-clear]');
      if(empty){
        ui.petTeamDraft[ui.petTeamPickerSlot-1]=0;
        ui.petTeamPickerSlot=0;
        const y=window.scrollY;render();window.scrollTo(0,y);
        void requestPetTeamPreview();
        return;
      }
      const option=event.target.closest('[data-team-pick-id]');
      if(option&&!option.disabled){
        const petId=Number(option.dataset.teamPickId||0);
        const chosen=collection().find(p=>Number(p.id)===petId);
        const slot=ui.petTeamPickerSlot-1;
        if(!chosen||slot<0||slot>2)return;
        const others=petTeamDraftIds().filter((_,i)=>i!==slot).map(id=>collection().find(p=>Number(p.id)===Number(id))).filter(Boolean);
        if(others.some(p=>Number(p.id)===petId||String(p.species)===String(chosen.species))){
          toast('Não é possível repetir a mesma espécie ou pet no time.');
          return;
        }
        ui.petTeamDraft[slot]=petId;
        ui.petTeamPickerSlot=0;
        const y=window.scrollY;render();window.scrollTo(0,y);
        void requestPetTeamPreview();
      }
    };
    const search=pickerOverlay.querySelector('[data-pet-picker-search]');
    if(search)search.oninput=()=>{ui.petTeamPickerQuery=search.value;updateList();};
    const sort=pickerOverlay.querySelector('[data-pet-picker-sort]');
    if(sort)sort.onchange=()=>{ui.petTeamPickerSort=sort.value;updateList();};
  }
  document.querySelectorAll('[data-pet-team-reset]').forEach(x=>x.onclick=()=>{
    ++ui.petTeamPreviewRequest;ui.petTeamDraft=null;ui.petTeamPreview=null;ui.petTeamPreviewKey='';
    const y=window.scrollY;render();window.scrollTo(0,y);
  });
  document.querySelectorAll('[data-pet-team-save]').forEach(x=>x.onclick=async()=>{
    if(ui.petTeamSaving||!petTeamHasChanges())return;
    const slots=[...petTeamDraftIds()];
    if(!slots[0])return toast('Escolha o pet Principal.');
    if(slots[2]&&!slots[1])return toast('Escolha o Suporte antes da Reserva.');
    const petIds=slots.filter(Boolean);
    if(new Set(petIds).size!==petIds.length)return toast('Não repita um pet no time.');
    ui.petTeamSaving=true;x.disabled=true;
    try{
      await doAction('pet.team',{petIds,replaceAll:true},{success:'🐾 Time Pet salvo com sucesso.'});
      ++ui.petTeamPreviewRequest;
      ui.petTeamDraft=null;ui.petTeamPreview=null;ui.petTeamPreviewKey='';
      const y=window.scrollY;render();window.scrollTo(0,y);
    }catch{
      ui.petTeamSaving=false;render();
      return;
    }
    ui.petTeamSaving=false;
  });
  document.querySelectorAll('[data-collar-tab]').forEach(x=>x.onclick=()=>{ui.collarTab=x.dataset.collarTab;ui.collarPage=0;ui.collarBought=null;render();$('#petCollarCentral')?.scrollIntoView({block:'start'});});
  document.querySelectorAll('[data-collar-page]').forEach(x=>x.onclick=()=>{ui.collarPage=Number(x.dataset.collarPage);render();$('#petCollarCentral')?.scrollIntoView({block:'start'});});
  document.querySelectorAll('[data-collar-buy]').forEach(x=>x.onclick=async()=>{
    const item=(ui.data?.petCollars||[]).find(c=>c.id===x.dataset.collarBuy);
    if(!item||ui.collarBusy||!confirm('Comprar '+item.name+' por '+money(item.price)+'?'))return;
    ui.collarBusy=true;try{await doAction('pet.collar.buy',{itemId:item.id},{success:'Coleira comprada.'});if(confirm('Equipar '+item.name+' agora?')){ui.collarBought=item.id;ui.collarTab='equip';ui.collarPage=0;render();$('#petCollarCentral')?.scrollIntoView({block:'start'});}}catch{}finally{ui.collarBusy=false;}
  });
  document.querySelectorAll('[data-collar-craft]').forEach(x=>x.onclick=async()=>{
    if(ui.collarBusy||!confirm('Fabricar a coleira mítica por R$ 500.000 e os materiais indicados?'))return;
    ui.collarBusy=true;try{const result=await doAction('pet.collar.craft',{},{success:'Coleira mítica fabricada.'});if(confirm('Equipar a coleira mítica agora?')){ui.collarBought=result.item.id;ui.collarTab='equip';ui.collarPage=0;render();$('#petCollarCentral')?.scrollIntoView({block:'start'});}}catch{}finally{ui.collarBusy=false;}
  });
  document.querySelectorAll('[data-collar-equip]').forEach(x=>x.onclick=async()=>{
    const petId=Number(x.dataset.collarEquip),itemId=x.parentElement.querySelector('[data-collar-select="'+petId+'"]')?.value;
    const pet=collection().find(p=>Number(p.id)===petId),catalog=ui.data?.petCollars||[],item=catalog.find(c=>c.id===itemId),old=catalog.find(c=>c.id===pet?.collar_id);
    if(ui.collarBusy||!item||!pet||!confirm(pet.name+': '+collarName(old)+' → '+collarName(item)+'?'+(old?' A anterior volta ao inventário.':'')))return;
    ui.collarBusy=true;try{await doAction('pet.collar.equip',{petId,itemId},{success:'Coleira equipada.'});ui.collarBought=null;}catch{}finally{ui.collarBusy=false;}
  });
  document.querySelectorAll('[data-collar-remove]').forEach(x=>x.onclick=async()=>{
    const petId=Number(x.dataset.collarRemove),pet=collection().find(p=>Number(p.id)===petId);
    if(ui.collarBusy||!pet||!confirm('Remover a coleira de '+pet.name+' e devolver ao inventário?'))return;
    ui.collarBusy=true;try{await doAction('pet.collar.remove',{petId},{success:'Coleira devolvida ao inventário.'});}catch{}finally{ui.collarBusy=false;}
  });
  document.querySelectorAll('[data-pet-select]').forEach(x=>x.onclick=()=>doAction('pet.select',{petId:Number(x.dataset.petSelect)},{}));
  document.querySelectorAll('[data-pet-rename]').forEach(x=>x.onclick=()=>{
    const petId=Number(x.dataset.petRename||0);
    const pet=collection().find(p=>Number(p.id)===petId)||{};
    const input=x.parentElement&&x.parentElement.querySelector('[data-pet-name]');
    const name=String(input&&input.value||'').trim();
    if(!petId) return toast('Pet inválido.');
    if(name.length<2) return toast('Digite um nome com pelo menos 2 caracteres.');
    if(name===String(pet.name||'')) return toast('Esse já é o nome desse pet.');
    doAction('pet.rename',{petId,name},{success:'✏️ Nome do pet alterado.'});
  });
  document.querySelectorAll('[data-pet-action]').forEach(x=>x.onclick=()=>doAction('pet.action',{action:x.dataset.petAction},{}));
  document.querySelectorAll('[data-pet-card-energy]').forEach(x=>x.onclick=async()=>{
    const activePet=collection().find(p=>p.active);
    if(!activePet)return toast('Selecione o pet ativo primeiro.');
    const stock=itemCount('energetico_pet');
    if(stock<1)return toast('Você não possui Energético Pet. Compre na Loja.');
    if(Number(activePet.energy||0)>=Number(activePet.max_energy||100))return toast('A energia do pet já está cheia.');
    x.disabled=true;
    try{await doAction('pet.energy',{itemId:'energetico_pet'},{});}
    catch{ x.disabled=false; }
  });
  document.querySelectorAll('[data-pet-summon]').forEach(x=>x.onclick=()=>doAction('pet.summon',{materialId:x.dataset.petSummon},{}));
  document.querySelectorAll('[data-player-heal]').forEach(x=>x.onclick=()=>doAction('player.heal',{}, {success:'❤️ Personagem curado.'}));
  document.querySelectorAll('[data-team-pet-heal],[data-pet-card-heal]').forEach(x=>x.onclick=()=>{
    const petId=Number(x.dataset.teamPetHeal||x.dataset.petCardHeal||0);
    if(petId>0) doAction('pet.heal',{petId},{success:'❤️ Cura aplicada ao pet.'});
  });
  document.querySelectorAll('[data-pet-heal]').forEach(x=>x.onclick=()=>doAction('pet.heal',{itemId:x.dataset.petHeal},{success:'❤️ Pet ativo curado.'}));
  document.querySelectorAll('[data-pet-energy]').forEach(x=>x.onclick=()=>doAction('pet.energy',{},{}));
  document.querySelectorAll('[data-item-equip]').forEach(x=>x.onclick=()=>doAction('item.equip',{itemId:x.dataset.itemEquip},{}));
  document.querySelectorAll('[data-relic-equip]').forEach(x=>x.onclick=async()=>{
    x.disabled=true;
    try{
      await doAction('relic.equip',{itemId:x.dataset.relicEquip},{success:'⚜️ Insígnia ativada.'});
      await loadRelics();render();
    }catch{ x.disabled=false; }
  });
  document.querySelectorAll('[data-relic-unequip]').forEach(x=>x.onclick=async()=>{
    x.disabled=true;
    try{await doAction('relic.unequip',{}, {success:'⚜️ Insígnia desequipada.'});await loadRelics();render();}
    catch{x.disabled=false;}
  });
  document.querySelectorAll('[data-stone-upgrade]').forEach(x=>x.onclick=async()=>{
   const r=(ui.data.appliedStoneUpgrades||[])[Number(x.dataset.stoneUpgrade)];
   if(!r?.quote||x.disabled||ui.enchantBusy||ui.enchantLoading)return;
   const q=r.quote;
   if(!confirm('Aprimorar '+r.stoneName+' Lv.'+r.level+' → Lv.'+q.next+' por '+money(q.cost)+'? Sucesso '+q.success+'%, falha '+q.failure+'%, quebra '+q.breakage+'%. Na quebra perde somente a pedra.'))return;
   x.disabled=true;
   try{await doAction('stone.upgrade',{itemId:r.itemId,stoneId:r.stoneId,index:r.index,level:r.level,levels:r.levels,token:crypto.randomUUID()},{});}finally{x.disabled=false;}
  });
  document.querySelectorAll('[data-item-upgrade]').forEach(x=>x.onclick=()=>doAction('item.upgrade',{itemId:x.dataset.itemUpgrade,sourceLevel:Number(x.dataset.sourceLevel),sourceKind:x.dataset.sourceKind},{}));
  document.querySelectorAll('[data-item-use]').forEach(x=>x.onclick=()=>doAction('item.use',{itemId:x.dataset.itemUse},{}));
  document.querySelectorAll('[data-box-open]').forEach(x=>x.onclick=()=>openLootBoxUI(x.dataset.boxOpen,1));
  document.querySelectorAll('[data-box-open-all]').forEach(x=>x.onclick=()=>openLootBoxUI(x.dataset.boxOpenAll,Number(x.dataset.boxQty||1),true));
  document.querySelectorAll('[data-loot-keep]').forEach(x=>x.onclick=()=>{if(ui.lootSaleBusy)return;setLootReveal(null);render();});
  document.querySelectorAll('[data-loot-close]').forEach(x=>x.onclick=()=>{if(ui.lootSaleBusy)return;setLootReveal(null);render();});
  document.querySelectorAll('[data-loot-sell]').forEach(x=>x.onclick=async()=>{
    const itemId=x.dataset.lootSell,qty=Number(x.dataset.lootSellQty||0);
    if(qty>0 && confirm('Vender '+qty+' unidade(s) desta recompensa?')){
      await sellLootSelection([{itemId,qty}]);
    }
  });
  document.querySelectorAll('[data-loot-sell-batch]').forEach(x=>x.onclick=async()=>{
    const entries=lootSellCandidates();
    if(!entries.length)return toast('Não há itens elegíveis para vender.');
    const units=entries.reduce((n,it)=>n+it.qty,0);
    if(confirm('Vender '+units+' recompensa(s) não lendária(s)? Insígnias, lendários, itens equipados e melhorias ficam protegidos.')){
      await sellLootSelection(entries.map(it=>({itemId:it.itemId,qty:it.qty})));
    }
  });
  document.querySelectorAll('[data-lucky-open]').forEach(x=>x.onclick=()=>doAction('item.lucky.open',{qty:Number(x.dataset.luckyOpen||1)},{}));
  document.querySelectorAll('[data-sell-duplicates]').forEach(x=>x.onclick=()=>{
    if(confirm('Vender somente as cópias repetidas de equipamentos? Itens atualmente equipados serão preservados.')) doAction('item.sellDuplicates',{},{}); 
  });
  document.querySelectorAll('[data-stone-sale-fill]').forEach(x=>x.onclick=()=>{if(!ui.stoneSaleBusy)fillStoneSale(x.dataset.stoneSaleFill)});
  document.querySelectorAll('[data-stone-sale-qty]').forEach(x=>x.oninput=()=>{
    if(ui.stoneSaleBusy)return;
    const item=freeStoneRows().find(i=>i.item_id===x.dataset.stoneSaleQty);
    if(!item)return;
    const qty=/^\d+$/.test(x.value)?Number(x.value):0;
    const max=inventorySaleLimit(item);
    const safe=Number.isSafeInteger(qty)&&qty>=0&&qty<=max?qty:0;
    ui.stoneSaleDraft[item.item_id]=safe;
    if(x.value!==''&&safe!==qty)x.value=String(safe);
    updateStoneSaleSummary();
  });
  document.querySelectorAll('[data-stone-sale-submit]').forEach(x=>x.onclick=()=>submitStoneSale());
  document.querySelectorAll('[data-item-sell]').forEach(x=>x.onclick=()=>sellInventoryItem(x.dataset.itemSell,1));
  document.querySelectorAll('[data-item-sell-custom]').forEach(x=>x.onclick=()=>{
    const item=(ui.data?.inventory||[]).find(i=>String(i.item_id)===x.dataset.itemSellCustom);
    const limit=item?inventorySaleLimit(item):0;
    if(limit<1)return toast('Este item não possui unidades disponíveis para venda.');
    const value=prompt('Quantidade de '+itemDisplayName(item)+' para vender (1 a '+limit+'):',String(Math.min(2,limit)));
    if(value===null)return;
    const clean=value.trim();
    const qty=/^[0-9]+$/.test(clean)?Number(clean):NaN;
    sellInventoryItem(x.dataset.itemSellCustom,qty);
  });
  document.querySelectorAll('[data-item-sell-all]').forEach(x=>x.onclick=()=>sellInventoryItem(x.dataset.itemSellAll,Number(x.dataset.itemSellQty)));
  document.querySelectorAll('[data-shop-buy]').forEach(x=>x.onclick=()=>doAction('item.buy',{itemId:x.dataset.shopBuy,qty:1},{}));
  document.querySelectorAll('[data-shop-buy-qty]').forEach(x=>x.onclick=()=>{
    const qty=Math.max(1,Math.min(9999,Number(prompt('Quantidade para comprar:','2'))||0));
    if(!qty) return;
    const unit=Number(x.dataset.shopPrice||0);
    if(unit>0 && Number((ui.data.profile||{}).cash||0)<unit*qty) return toast('Saldo insuficiente para '+qty+' unidade(s).');
    doAction('item.buy',{itemId:x.dataset.shopBuyQty,qty},{});
  });
  document.querySelectorAll('[data-raid-create]').forEach(x=>x.onclick=()=>doAction('raid.create',{level:Number(x.dataset.raidCreate),name:ui.data.profile.push_name},{}));
  document.querySelectorAll('[data-raid-select]').forEach(x=>x.onclick=()=>{
    const level=Number(x.dataset.raidSelect);
    ui.selectedRaidLevel=Number(ui.selectedRaidLevel)===level?null:level;
    render();
  });
  document.querySelectorAll('[data-raid-join]').forEach(x=>x.onclick=()=>doAction('raid.join',{level:Number(x.dataset.raidJoin),name:ui.data.profile.push_name},{}));
  document.querySelectorAll('[data-raid-start]').forEach(x=>x.onclick=async()=>{
    const level=Number(x.dataset.raidStart);
    await doAction('raid.start',{level:level},{success:'⚔️ Raid iniciada. AUTO no servidor: continua mesmo com o app em segundo plano.'});
  });
  document.querySelectorAll('[data-raid-cancel]').forEach(x=>x.onclick=()=>doAction('raid.cancel',{level:Number(x.dataset.raidCancel)},{}));
  document.querySelectorAll('[data-raid-round]').forEach(x=>x.onclick=async()=>{
    const level=Number(x.dataset.raidRound);
    const result=await doAction('raid.round',{level},{});
    animateCombatImpact('raid',result,level);
  });
  document.querySelectorAll('[data-raid-auto]').forEach(x=>x.onclick=()=>{
    const level=Number(x.dataset.raidAuto);
    doAction('raid.auto',{level},{success:'⚡ Automação da Raid confirmada no servidor.'});
  });
  document.querySelectorAll('[data-boss-start]').forEach(x=>x.onclick=()=>doAction('boss.start',{},{}));
  document.querySelectorAll('[data-boss-target]').forEach(x=>x.onclick=()=>{stopBossAuto();ui.bossTarget=x.dataset.bossTarget;render();});
  document.querySelectorAll('[data-boss-attack]').forEach(x=>x.onclick=async()=>{
    const b=activeBoss();if(!b)return;
    const result=await doAction('boss.attack',{name:ui.data.profile.push_name,usePet:true,...(ui.data?.rebootV2?{target:b.target}:{})},{});
    animateCombatImpact('boss',result);
  });
  document.querySelectorAll('[data-boss-auto]').forEach(x=>x.onclick=toggleBossAuto);
  document.querySelectorAll('[data-business-upgrade]').forEach(x=>x.onclick=()=>doAction('business.upgrade',{id:x.dataset.businessUpgrade,targetLevel:Number(x.dataset.businessTargetLevel)},{}));
  document.querySelectorAll('[data-deposit]').forEach(x=>x.onclick=()=>{
    const input=document.querySelector('[data-bank-amount]');
    const amount=Math.floor(Number(input&&input.value||0));
    if(amount>0) doAction('deposit',{amount},{});
    else toast('Digite um valor válido para depositar.');
  });
  document.querySelectorAll('[data-deposit-all]').forEach(x=>x.onclick=()=>{
    const amount=Number((ui.data.profile||{}).cash||0);
    if(amount>0) doAction('deposit',{amount:'total'},{});
    else toast('Você não tem dinheiro na carteira para depositar.');
  });
  document.querySelectorAll('[data-withdraw]').forEach(x=>x.onclick=()=>{
    const input=document.querySelector('[data-bank-amount]');
    const amount=Math.floor(Number(input&&input.value||0));
    if(amount>0) doAction('withdraw',{amount},{});
    else toast('Digite um valor válido para sacar.');
  });
  document.querySelectorAll('[data-withdraw-all]').forEach(x=>x.onclick=()=>{
    const amount=Number((ui.data.profile||{}).bank||0);
    if(amount>0) doAction('withdraw',{amount},{});
    else toast('Você não tem saldo no banco para sacar.');
  });
  document.querySelectorAll('[data-house-buy]').forEach(x=>x.onclick=()=>doAction('house.buy',{id:x.dataset.houseBuy},{}));
  document.querySelectorAll('[data-car-buy]').forEach(x=>x.onclick=()=>doAction('car.buy',{id:x.dataset.carBuy},{}));
  document.querySelectorAll('[data-car-sell]').forEach(x=>x.onclick=()=>doAction('car.sell',{id:x.dataset.carSell},{}));
  document.querySelectorAll('[data-moto-buy]').forEach(x=>x.onclick=()=>doAction('motorcycle.buy',{id:x.dataset.motoBuy},{}));
  document.querySelectorAll('[data-moto-sell]').forEach(x=>x.onclick=()=>doAction('motorcycle.sell',{id:x.dataset.motoSell},{}));
  document.querySelectorAll('[data-business-buy]').forEach(x=>x.onclick=()=>doAction('business.buy',{id:x.dataset.businessBuy},{}));
  document.querySelectorAll('[data-clt-hire]').forEach(x=>x.onclick=()=>{
    const input=prompt('Tipo/número do motorista CLT:','1');
    if(input) doAction('cltUber.hire',{input},{});
  });
  document.querySelectorAll('[data-clt-start]').forEach(x=>x.onclick=()=>{
    const driverSlot=Number(prompt('Slot do motorista:','1'));
    const carSlot=Number(prompt('Slot do carro:','1'));
    if(driverSlot>0&&carSlot>0) doAction('cltUber.start',{driverSlot,carSlot},{});
  });
  document.querySelectorAll('[data-loan-pay]').forEach(x=>x.onclick=()=>doAction('loan.pay',{amount:x.dataset.loanPay},{}));
  document.querySelectorAll('[data-loan-accept]').forEach(x=>x.onclick=()=>doAction('loan.accept',{id:Number(x.dataset.loanAccept)},{}));
  document.querySelectorAll('[data-loan-reject]').forEach(x=>x.onclick=()=>doAction('loan.reject',{id:Number(x.dataset.loanReject)},{}));
  document.querySelectorAll('[data-alpha-arena-refresh]').forEach(x=>x.onclick=async()=>{x.disabled=true;await loadAlphaArena();render();});
  document.querySelectorAll('[data-alpha-arena-fight]').forEach(x=>x.onclick=async()=>{
    if(ui.alphaArenaBusy)return;
    const chosen=x.dataset.alphaArenaFight;
    if(!confirm('Desafiar este guardião? O combate consome HP real, tentativa diária e energia do pet participante.'))return;
    ui.alphaArenaBusy=true;
    document.querySelectorAll('[data-alpha-arena-fight]').forEach(b=>b.disabled=true);
    try{await doAction('arena.battle',{difficulty:chosen},{});}catch{}finally{ui.alphaArenaBusy=false;await loadAlphaArena();render();}
  });
  document.querySelectorAll('[data-duel-target]').forEach(x=>x.onchange=()=>{
    ui.duelTarget=x.value;
    render();
  });
  document.querySelectorAll('[data-duel-select-only]').forEach(x=>x.onclick=()=>{
    ui.duelTarget=x.dataset.duelSelectOnly;
    render();
    window.scrollTo({top:0,left:0,behavior:'smooth'});
  });
  document.querySelectorAll('[data-duel-launch]').forEach(x=>x.onclick=async()=>{
    ui.duelTarget=x.dataset.duelLaunch;
    const target=roster().find(m=>m.jid===ui.duelTarget);
    if(!target)return;
    const me=profile();
    const expectedHp={attackerHp:Number(me.effective_hp??me.hp??0),attackerMaxHp:Math.max(1,Number(me.effective_max_hp??me.max_hp??1)),defenderHp:Number(target.effective_hp??target.hp??0),defenderMaxHp:Math.max(1,Number(target.effective_max_hp??target.max_hp??1))};
    x.disabled=true;
    try{await doAction('battle',{targetJid:ui.duelTarget,expectedHp,useLiveHp:x.dataset.liveHp==='1'},{});}catch{}finally{x.disabled=false;}
  });
  document.querySelectorAll('[data-duel-pet-launch]').forEach(x=>x.onclick=async()=>{
    ui.duelTarget=x.dataset.duelPetLaunch;
    await doAction('petduel',{targetJid:ui.duelTarget},{});
  });
  document.querySelectorAll('[data-battle]').forEach(x=>x.onclick=async()=>{
    ui.duelTarget=x.dataset.battle;
    await doAction('battle',{targetJid:ui.duelTarget},{});
  });
  document.querySelectorAll('[data-petduel]').forEach(x=>x.onclick=async()=>{
    ui.duelTarget=x.dataset.petduel;
    await doAction('petduel',{targetJid:ui.duelTarget},{});
  });
  document.querySelectorAll('[data-coin-duel]').forEach(x=>x.onclick=()=>{
    const amount=Number(prompt('Aposta do Cara ou Coroa:','1000'));
    if(!(amount>=10)) return;
    const choice=String(prompt('Escolha: cara ou coroa','cara')||'').trim().toLowerCase();
    if(['cara','coroa'].includes(choice)) doAction('game.coinDuel.create',{targetJid:x.dataset.coinDuel,amount,choice},{});
  });
  document.querySelectorAll('[data-rps-duel]').forEach(x=>x.onclick=()=>{
    const amount=Number(prompt('Aposta do Pedra/Papel/Tesoura:','1000'));
    if(!(amount>=10)) return;
    const choice=String(prompt('Escolha: pedra, papel ou tesoura','pedra')||'').trim().toLowerCase();
    if(['pedra','papel','tesoura'].includes(choice)) doAction('game.rpsDuel.create',{targetJid:x.dataset.rpsDuel,amount,choice},{});
  });
  document.querySelectorAll('[data-coin-duel-accept]').forEach(x=>x.onclick=()=>doAction('game.coinDuel.accept',{},{}));
  document.querySelectorAll('[data-rps-duel-accept]').forEach(x=>x.onclick=()=>{
    const choice=String(prompt('Escolha: pedra, papel ou tesoura','pedra')||'').trim().toLowerCase();
    if(['pedra','papel','tesoura'].includes(choice)) doAction('game.rpsDuel.accept',{choice},{});
  });
  document.querySelectorAll('[data-rob]').forEach(x=>x.onclick=()=>doAction('rob',{targetJid:x.dataset.rob},{}));
  document.querySelectorAll('[data-transfer]').forEach(x=>x.onclick=()=>{
    const amount=Number(prompt('Valor do PIX:','1000'));
    if(amount>0) doAction('transfer',{targetJid:x.dataset.transfer,amount},{});
  });
  document.querySelectorAll('[data-loan-offer]').forEach(x=>x.onclick=()=>{
    const amount=Number(prompt('Valor do empréstimo:','5000'));
    if(amount>0) doAction('loan.offer',{targetJid:x.dataset.loanOffer,amount},{});
  });
  document.querySelectorAll('[data-relationship-propose]').forEach(x=>x.onclick=()=>doAction('relationship.propose',{targetJid:x.dataset.relationshipPropose},{}));
  document.querySelectorAll('[data-relationship-accept-pending]').forEach(x=>x.onclick=()=>doAction('relationship.accept',{targetJid:x.dataset.relationshipAcceptPending},{success:'💍 Pedido aceito. Vocês agora estão casados.'}));
  document.querySelectorAll('[data-relationship-reject-pending]').forEach(x=>x.onclick=()=>doAction('relationship.reject',{targetJid:x.dataset.relationshipRejectPending},{success:'Pedido de casamento recusado.'}));
  document.querySelectorAll('[data-relationship-divorce]').forEach(x=>x.onclick=()=>doAction('relationship.divorce',{},{}));

  document.querySelectorAll('[data-market-buy]').forEach(x=>x.onclick=()=>doAction('market.buy',{listingId:Number(x.dataset.marketBuy)},{}));
  document.querySelectorAll('[data-market-cancel]').forEach(x=>x.onclick=()=>doAction('market.cancel',{listingId:Number(x.dataset.marketCancel)},{}));
  document.querySelectorAll('[data-market-announce]').forEach(x=>x.onclick=()=>{
    const itemId=x.dataset.marketAnnounce;
    const maxQty=Math.max(1,Number(x.dataset.marketMax||1));
    const ref=Math.max(0,Number(x.dataset.marketRef||0));
    const rawQty=prompt('Quantidade para anunciar (máx. '+maxQty+'):','1');
    if(rawQty===null)return;
    const qty=Number(rawQty);
    if(!Number.isSafeInteger(qty)||qty<1||qty>maxQty){alert('Quantidade inválida.');return;}
    const suggested=Math.min(5000000,ref>0?ref*qty:1000);
    const rawPrice=prompt('Preço total do anúncio (máx. R$ 5 milhões):\nSugestão pela referência atual: '+money(suggested),String(suggested));
    if(rawPrice===null)return;
    const price=Number(rawPrice);
    if(!Number.isSafeInteger(price)||price<1||price>5000000){alert('Preço total inválido.');return;}
    doAction('market.create',{itemId,qty,price},{});
  });

  document.querySelectorAll('[data-clan-create]').forEach(x=>x.onclick=()=>{
    const name=prompt('Nome do novo clã:','Alpha');
    if(name) doAction('clan.create',{name},{});
  });
  document.querySelectorAll('[data-clan-accept]').forEach(x=>x.onclick=()=>doAction('clan.accept',{},{}));
  document.querySelectorAll('[data-clan-leave]').forEach(x=>x.onclick=()=>{
    const confirmedClanId=x.dataset.clanLeave;
    if(confirmedClanId&&!confirm('Excluir o clã é irreversível. Serão cobrados R$ 10.000.000 da sua carteira. Confirmar?'))return;
    doAction('clan.leave',confirmedClanId?{confirmedClanId}:{},{});
  });
  document.querySelectorAll('[data-clan-donate]').forEach(x=>x.onclick=()=>{
    const amount=Number(prompt('Valor da doação ao clã:','1000'));
    if(amount>0) doAction('clan.donate',{amount},{});
  });
  document.querySelectorAll('[data-clan-invite-selected]').forEach(x=>x.onclick=()=>{
    const ref=document.querySelector('[data-clan-invite-select]')?.value||'';
    if(!ref){toast('Escolha um jogador sem clã.');return;}
    void doAction('clan.invite',{targetJid:ref},{});
  });
  document.querySelectorAll('[data-clan-kick]').forEach(x=>x.onclick=()=>doAction('clan.kick',{targetJid:x.dataset.clanKick},{}));
  document.querySelectorAll('[data-clan-transfer]').forEach(x=>x.onclick=()=>doAction('clan.transfer',{targetJid:x.dataset.clanTransfer},{}));

  document.querySelectorAll('[data-game-coin-choice]').forEach(x=>x.onclick=()=>{
    const amount=Math.floor(Number((document.querySelector('[data-coin-amount]')||{}).value||0));
    if(amount>0) doAction('game.coinflip',{amount,choice:x.dataset.gameCoinChoice},{}); else toast('Digite uma aposta válida.');
  });
  document.querySelectorAll('[data-game-roulette-choice]').forEach(x=>x.onclick=()=>{
    const amount=Math.floor(Number((document.querySelector('[data-roulette-amount]')||{}).value||0));
    if(amount>0) doAction('game.roulette',{amount,choice:x.dataset.gameRouletteChoice},{}); else toast('Digite uma aposta válida.');
  });
  document.querySelectorAll('[data-game-rps-choice]').forEach(x=>x.onclick=()=>doAction('game.rps',{choice:x.dataset.gameRpsChoice},{}));
  document.querySelectorAll('[data-game-dungeon]').forEach(x=>x.onclick=()=>doAction('dungeon',{},{}));
  document.querySelectorAll('[data-quiz-start]').forEach(x=>x.onclick=()=>doAction('game.quiz.start',{},{}));
  document.querySelectorAll('[data-quiz-answer]').forEach(x=>x.onclick=()=>{
    const answer=String((document.querySelector('[data-quiz-input]')||{}).value||'').trim();
    if(answer) doAction('game.quiz.answer',{answer},{}); else toast('Digite sua resposta.');
  });
  document.querySelectorAll('[data-number-start]').forEach(x=>x.onclick=()=>doAction('game.number.start',{},{}));
  document.querySelectorAll('[data-number-guess]').forEach(x=>x.onclick=()=>{
    const guess=Math.floor(Number((document.querySelector('[data-number-input]')||{}).value||0));
    if(guess>0) doAction('game.number.guess',{guess},{}); else toast('Digite um número válido.');
  });
  document.querySelectorAll('[data-hangman-start]').forEach(x=>x.onclick=()=>doAction('game.hangman.start',{},{}));
  document.querySelectorAll('[data-hangman-send]').forEach(x=>x.onclick=()=>{
    const value=String((document.querySelector('[data-hangman-input]')||{}).value||'').trim();
    if(!value) return toast('Digite uma letra ou palavra.');
    if(value.length===1) doAction('game.hangman.letter',{letter:value},{});
    else doAction('game.hangman.word',{word:value},{});
  });
  document.querySelectorAll('[data-group-roulette-create]').forEach(x=>x.onclick=()=>{
    const amount=Number(prompt('Aposta:','1000')), choice=prompt('Escolha:','vermelho');
    if(amount>0&&choice) doAction('game.groupRoulette.create',{amount,choice},{});
  });
  document.querySelectorAll('[data-group-roulette-join]').forEach(x=>x.onclick=()=>{
    const amount=Number(prompt('Aposta:','1000')), choice=prompt('Escolha:','vermelho');
    if(amount>0&&choice) doAction('game.groupRoulette.join',{amount,choice},{});
  });
  document.querySelectorAll('[data-group-roulette-spin]').forEach(x=>x.onclick=()=>doAction('game.groupRoulette.spin',{},{}));
  document.querySelectorAll('[data-tournament-create]').forEach(x=>x.onclick=()=>{
    const amount=Number(prompt('Entrada do torneio:','1000'));
    if(amount>0) doAction('game.tournament.create',{amount},{});
  });
  document.querySelectorAll('[data-tournament-join]').forEach(x=>x.onclick=()=>doAction('game.tournament.join',{},{}));
  document.querySelectorAll('[data-tournament-start]').forEach(x=>x.onclick=()=>doAction('game.tournament.start',{},{}));

  document.querySelectorAll('[data-sleep]').forEach(x=>x.onclick=()=>doAction(x.dataset.sleep==='wake'?'sleep.wake':'sleep.start',{},{}));
  document.querySelectorAll('[data-carpinar]').forEach(x=>x.onclick=()=>{if(x.dataset.carpinar==='leave') doAction('carpinar.leave',{},{});});
  document.querySelectorAll('[data-carpinar-hours]').forEach(x=>x.onclick=()=>doAction('carpinar.start',{hours:Number(x.dataset.carpinarHours)},{}));
  document.querySelectorAll('[data-pet-adventure]').forEach(x=>x.onclick=()=>doAction('pet.adventure',{},{}));
  document.querySelectorAll('[data-pet-expedition]').forEach(x=>x.onclick=()=>{
    const petId=Number((document.querySelector('[data-expedition-pet]')||{}).value||0);
    const hours=Number((document.querySelector('[data-expedition-hours]')||{}).value||0);
    if(!petId) return toast('Escolha o pet da expedição.');
    if(hours>0) doAction('pet.expedition.start',{petId,hours},{});
  });
  document.querySelectorAll('[data-pet-expedition-resolve]').forEach(x=>x.onclick=()=>doAction('pet.expedition.resolve',{},{}));
  document.querySelectorAll('[data-missions-claim]').forEach(x=>x.onclick=()=>doAction('missions.claim',{},{}));
  document.querySelectorAll('[data-level-claim]').forEach(x=>x.onclick=()=>doAction('level.claim',{},{}));
  document.querySelectorAll('[data-group-mission-claim]').forEach(x=>x.onclick=()=>doAction('groupMission.claim',{},{}));
  document.querySelectorAll('[data-group-event-claim]').forEach(x=>x.onclick=()=>doAction('groupEvent.claim',{},{}));
  document.querySelectorAll('[data-event-center-refresh]').forEach(button=>button.onclick=async()=>{
    if(ui.eventCenterLoading)return;
    button.disabled=true;
    button.textContent='Atualizando…';
    await Promise.all([loadEventCenter(true),loadBingoV2(),syncExtras(true).catch(()=>null)]);
    if(Date.now()-ui.lastFullSyncAt>45000)await sync(true,true);
    if(ui.page==='events')render();
    if(ui.eventCenterError)toast(ui.eventCenterError);
    else toast('🎉 Eventos atualizados.');
  });
  document.querySelectorAll('[data-event-copy]').forEach(button=>button.onclick=async()=>{
    const command=String(button.dataset.eventCopy||'').trim();
    if(!/^(?:!mimic(?: (?:status|ranking|trocar (?:rara|epica)))?|!7pecados|!atacar)$/.test(command))return;
    try{
      if(!navigator.clipboard?.writeText)throw new Error('Área de transferência indisponível');
      await navigator.clipboard.writeText(command);
      toast('📋 '+command+' copiado. Envie no grupo do Alpha Bot.');
    }catch{
      window.prompt('Copie este comando e envie no grupo do WhatsApp:',command);
    }
  });
}


function updateEventCenterCountdowns(){
  if(ui.page!=='events'||document.hidden)return;
  const now=Date.now();
  document.querySelectorAll('[data-event-countdown]').forEach(element=>{
    const target=Number(element.dataset.eventCountdown||0);
    const phase=String(element.dataset.eventStatus||'');
    if(!target)return;
    if(phase==='cooldown'){
      element.textContent=target>now?'⏳ Próxima caça em '+eventCenterRemaining(target,now):'⚔️ Caçada disponível no WhatsApp';
    }else if(phase==='upcoming'){
      element.textContent=target>now?'Começa em '+eventCenterRemaining(target,now):'✅ Horário de início chegou • Atualize';
    }else if(phase==='active'){
      element.textContent=target>now?'Termina em '+eventCenterRemaining(target,now):'🏁 Horário encerrado • Atualize';
    }else element.textContent='Encerrado';
  });
}
// Client-only clock; does not query Render or Aiven in the background.
setInterval(updateEventCenterCountdowns,15000);

// Raid automática agora roda no servidor. Mantemos estes helpers apenas para
// limpar timers antigos de sessões abertas antes desta versão.
function stopRaidAuto(){
  if(ui.raidTimer) clearInterval(ui.raidTimer);
  ui.raidTimer=null; ui.raidLevel=null;
}
function stopBossAuto(){
  if(ui.bossTimer) clearInterval(ui.bossTimer);
  ui.bossTimer=null;
}
function toggleBossAuto(){
  if(ui.bossTimer){stopBossAuto();render();return;}
  const b=activeBoss();if(!b)return;
  const target=b.target,identity=String(b.eventId||b.weekendKey||b.startedAt||b.name||'');
  let busy=false;
  const matches=()=>bossChoices().some(x=>x.target===target&&String(x.eventId||x.weekendKey||x.startedAt||x.name||'')===identity);
  const tick=async()=>{
    if(busy)return;
    if(!matches()){stopBossAuto();render();return;}
    busy=true;
    try{
      const result=await doAction('boss.attack',{name:ui.data.profile.push_name,usePet:true,...(ui.data?.rebootV2?{target}:{})},{quiet:true,afterSync:false});
      await syncBossLive();
      animateCombatImpact('boss',result);
      if(result?.dead||!matches()){stopBossAuto();render();}
    }catch{stopBossAuto();render();}finally{busy=false;}
  };
  const ms=b.event&&!['natal_guardiao_20261225','vharzun_202612'].includes(b.eventId)?8000:10000;
  ui.bossTimer=setInterval(tick,ms);tick();render();
}

$('#showCodeFormBtn').onclick=()=>showCodePanel();
$('#backToPasswordBtn').onclick=()=>{
  history.replaceState({},document.title,'/rpg');
  showPasswordLogin();
};

$('#passwordLoginForm').addEventListener('submit',async e=>{
  e.preventDefault();
  $('#linkError').textContent='';
  try{
    const session=await api('/api/v1/auth/login',{method:'POST',
      body:JSON.stringify({phone:$('#loginPhone').value,password:$('#loginPassword').value})});
    await finishWebLogin(session);
  }catch(err){ $('#linkError').textContent=err.message; }
});

$('#linkForm').addEventListener('submit',async e=>{
  e.preventDefault();
  $('#linkError').textContent='';
  try{await openWebCode($('#linkCode').value);}
  catch(err){$('#linkError').textContent=err.message;}
});

$('#registerForm').addEventListener('submit',async e=>{
  e.preventDefault();
  $('#linkError').textContent='';
  try{
    const password=$('#registerPassword').value;
    if(password!==$('#registerConfirm').value)throw new Error('As senhas não conferem.');
    const session=await api('/api/v1/auth/register',{method:'POST',
      body:JSON.stringify({code:pendingWebCode,password})});
    await finishWebLogin(session);
  }catch(err){$('#linkError').textContent=err.message;}
});

$('#recoverForm').addEventListener('submit',async e=>{
  e.preventDefault();
  $('#linkError').textContent='';
  try{
    const password=$('#recoverPassword').value;
    if(password!==$('#recoverConfirm').value)throw new Error('As senhas não conferem.');
    const session=await api('/api/v1/auth/recover',{method:'POST',
      body:JSON.stringify({code:pendingWebCode,password})});
    await finishWebLogin(session);
  }catch(err){$('#linkError').textContent=err.message;}
});
$('#logoutBtn').onclick=()=>logout(true);
$('#menuBtn').onclick=()=>setMenu(!$('#sidebar').classList.contains('open'));
$('#menuBackdrop').onclick=()=>setMenu(false);
$('#menuBackdrop').addEventListener('touchmove',e=>e.preventDefault(),{passive:false});
document.addEventListener('keydown',e=>{if(e.key==='Escape') setMenu(false);});

async function checkWebBuild(){
  if(document.hidden)return;
  try{
    const res=await fetch('/version.json?ts='+Date.now(),{cache:'no-store'});
    if(!res.ok)return;
    const latest=await res.json();
    if((latest.buildId&&latest.buildId!==WEB_BUILD_ID)||(latest.assetVersion&&latest.assetVersion!==WEB_ASSET_ID)){
      toast('Nova versão Alpha Web disponível. Atualizando...');
      const registration=await navigator.serviceWorker?.getRegistration('/');
      await registration?.update().catch(()=>null);
      window.location.reload();
    }
  }catch{} // Falha de rede não autoriza nenhuma ação antiga: o servidor valida a versão.
}
document.addEventListener('visibilitychange',()=>{
  if(!document.hidden){void checkWebBuild();if(ui.token&&Date.now()-ui.lastFullSyncAt>60000)sync(true);}
});
setInterval(()=>{if(!document.hidden)void checkWebBuild();},60000);

// Full bootstrap no more often than 2 minutes, plus explicit actions/refresh.
setInterval(()=>{
  if(!document.hidden && ui.token && !ui.syncing) sync(true);
},120000);

// During Boss/Raid views, use the small HP endpoint only.
setInterval(()=>{void syncBossLive();},25000);
setInterval(()=>{
  if(!document.hidden && ui.token){refreshLiveCountdowns();if(ui.page==='racing'&&updateRacingClocks()&&Date.now()>=(ui.racingNextCompletionRefreshAt||0)){ui.racingNextCompletionRefreshAt=Date.now()+30000;void loadRacing(true);}}
},1000);

// A mudança apenas de fragmento não executa boot novamente.
window.addEventListener('hashchange',()=>{
  if(!new URLSearchParams(location.hash.slice(1)).get('code'))return;
  ui.token='';ui.data=null;ui.catalog=null;
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(SWITCH_PENDING_KEY);
  stopRaidAuto();stopBossAuto();
  showLogin();
  location.reload();
});

(async function boot(){
  renderNav();
  const params=new URLSearchParams(location.search);
  const hashParams=new URLSearchParams(String(location.hash||'').replace(/^#/,''));
  const linked=hashParams.get('code') || params.get('link');
  // Código individual em fragmento: nunca transmitir credenciais por URL.
  // O código só é consumido após cadastro ou recuperação explícita da senha.
  if(linked){
    // A new !web proof MUST NOT inherit an old session from this browser.
    // Otherwise visibility/polling or a reload could open another player's RPG
    // before any password is typed, even while the recovery form is visible.
    ui.token='';
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(SWITCH_PENDING_KEY);
    showCodePanel();
    $('#linkCode').value=linked;
    showLogin();
    try{await openWebCode(linked);}
    catch(err){$('#linkError').textContent=err.message;}
    return;
  }

  if(ui.token){
    showApp();
    await sync(true);
    if(ui.token) return;
  }

  showLogin();
})();

// Auction-only updates: never poll inventory, pets, or economy while viewing other pages.
setInterval(()=>{if(ui.page==='auction'&&ui.token&&!ui.auctionLoading&&!ui.auctionSubmitting)void loadAuction()},8000);

// Cerco: atualização somente na aba Clã; sem polling do resto do RPG.
setInterval(()=>{if(ui.page==='clan'&&ui.token&&!document.hidden&&!ui.siegeLoading&&!ui.siegeBusy)void loadSiege(false)},15000);
