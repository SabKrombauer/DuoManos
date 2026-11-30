import type { LibrasSign } from '../data/librasSigns';
import { normalizePortuguese } from './vlibrasGloss';

export type DictionaryCategoryId =
  | 'alfabeto'
  | 'numeros-cardinais'
  | 'numeros-ordinais'
  | 'cumprimentos'
  | 'comidas'
  | 'cores'
  | 'familia'
  | 'tempo'
  | 'animais'
  | 'verbos'
  | 'saude'
  | 'lugares'
  | 'higiene'
  | 'outros';

export interface DictionaryCategoryMeta {
  id: DictionaryCategoryId;
  label: string;
  description: string;
}

export const DICTIONARY_CATEGORIES: ReadonlyArray<DictionaryCategoryMeta> = [
  {
    id: 'alfabeto',
    label: 'Alfabeto',
    description: 'Letras do alfabeto manual (A–Z e Ç) para datilologia.',
  },
  {
    id: 'numeros-cardinais',
    label: 'Números Cardinais',
    description: 'Números usados para contagem, idades e quantidades.',
  },
  {
    id: 'numeros-ordinais',
    label: 'Números Ordinais',
    description: 'Números para ordem, sequência e classificação (1º, 2º, 3º...).',
  },
  {
    id: 'cumprimentos',
    label: 'Cumprimentos',
    description: 'Saudações, agradecimentos, pedidos de licença e despedidas.',
  },
  {
    id: 'comidas',
    label: 'Comidas e Bebidas',
    description: 'Alimentos, frutas, bebidas e refeições do dia a dia.',
  },
  {
    id: 'cores',
    label: 'Cores',
    description: 'Cores básicas e tonalidades em Libras.',
  },
  {
    id: 'familia',
    label: 'Família e Pessoas',
    description: 'Familiares, pronomes pessoais e relações sociais.',
  },
  {
    id: 'tempo',
    label: 'Tempo e Dias',
    description: 'Dias da semana, meses, períodos do dia e noções de tempo.',
  },
  {
    id: 'animais',
    label: 'Animais',
    description: 'Animais domésticos, da fauna e insetos.',
  },
  {
    id: 'verbos',
    label: 'Verbos e Ações',
    description: 'Ações cotidianas e verbos de comunicação em Libras.',
  },
  {
    id: 'saude',
    label: 'Saúde e Corpo',
    description: 'Partes do corpo, bem-estar e atendimentos de saúde.',
  },
  {
    id: 'lugares',
    label: 'Lugares',
    description: 'Espaços da casa, escola, cidade e trabalho.',
  },
  {
    id: 'higiene',
    label: 'Higiene',
    description: 'Cuidados pessoais, banho, limpeza e higiene do dia a dia.',
  },
  {
    id: 'outros',
    label: 'Outros Sinais',
    description: 'Demais palavras e expressões do acervo oficial VLibras.',
  },
];

const CARDINAL_RANK: Record<string, number> = {
  '0': 0, ZERO: 0.5,
  '1': 1, UM: 1.5, UMA: 1.6,
  '2': 2, DOIS: 2.5, DUAS: 2.6,
  '3': 3, TRES: 3.5,
  '4': 4, QUATRO: 4.5,
  '5': 5, CINCO: 5.5,
  '6': 6, SEIS: 6.5,
  '7': 7, SETE: 7.5,
  '8': 8, OITO: 8.5,
  '9': 9, NOVE: 9.5,
  DEZ: 10, ONZE: 11, DOZE: 12, TREZE: 13, CATORZE: 14, QUATORZE: 14.5,
  QUINZE: 15, DEZESSEIS: 16, DEZESSETE: 17, DEZOITO: 18, DEZENOVE: 19,
  VINTE: 20, TRINTA: 30, QUARENTA: 40, CINQUENTA: 50,
  SESSENTA: 60, SETENTA: 70, OITENTA: 80, NOVENTA: 90,
  CEM: 100, CENTO: 100.5, DUZENTOS: 200, TREZENTOS: 300, QUATROCENTOS: 400,
  QUINHENTOS: 500, SEISCENTOS: 600, SETECENTOS: 700, OITOCENTOS: 800, NOVECENTOS: 900,
  MIL: 1000, MILHAO: 1000000, BILHAO: 1000000000,
};

const ORDINAL_RANK: Record<string, number> = {
  PRIMEIRO: 1, PRIMEIRA: 1.1,
  SEGUNDO: 2, SEGUNDA: 2.1,
  TERCEIRO: 3, TERCEIRA: 3.1,
  QUARTO: 4, QUARTA: 4.1,
  QUINTO: 5, QUINTA: 5.1,
  SEXTO: 6, SEXTA: 6.1,
  SETIMO: 7, SETIMA: 7.1,
  OITAVO: 8, OITAVA: 8.1,
  NONO: 9, NONA: 9.1,
  DECIMO: 10, DECIMA: 10.1,
  VIGESIMO: 20, TRIGESIMO: 30, CENTESIMO: 100, MILESIMO: 1000,
};

const ORDINAL_EXCLUDED_GLOSSES = new Set([
  'PRIMEIRA_DAMA', 'PRIMEIRA_SECRETARIA', 'PRIMEIRA_VICE_PRESIDENTE',
  'PRIMEIRO_SECRETARIO', 'PRIMEIRO_SIGNATARIO', 'PRIMEIRO_VICE_PRESIDENTE',
  'SEGUNDA_DAMA', 'SEGUNDA_GUERRA_MUNDIAL', 'SEGUNDA_SECRETARIA', 'SEGUNDA_VICE_PRESIDENTE',
  'SEGUNDO&TEMPO', 'SEGUNDO_SECRETARIO', 'SEGUNDO_VICE_PRESIDENTE',
  'TERCEIRA_SECRETARIA', 'TERCEIRO_SECRETARIO', 'TERCEIRO_SETOR', 'TERCEIRO&MEDIADOR', 'TERCEIRO&JURIDICO',
  'QUARTA_SECRETARIA', 'QUARTA_SERIE', 'QUARTO&COMODO', 'QUARTO_DE_PLENARIO', 'QUARTO_SECRETARIO',
  'QUINTA_SERIE', 'QUINTO_CONSTITUCIONAL', 'QUINTO&LOCAL',
  'OITAVA_SERIE',
  'SEGUNDA_FEIRA', 'TERCA_FEIRA', 'QUARTA_FEIRA', 'QUINTA_FEIRA', 'SEXTA_FEIRA',
]);

const CARDINAL_EXCLUDED_GLOSSES = new Set([
  'DOIS_PONTOS', 'DOIS_RIACHOS', 'DOIS_RIACHOS&CIDADE', 'DOIS_TERCOS&FRACAO',
  'DOIS_TURNOS', 'DEZ_MANDAMENTOS', 'DOZE_APOSTOLOS', 'ZERO_A_ZERO', 'ZERO_QUILOMETRO',
]);

const CUMPRIMENTOS_KEYS = new Set([
  'OLA', 'OI', 'BOM_DIA', 'BOA_TARDE', 'BOA_NOITE', 'TUDO_BEM',
  'OBRIGADO', 'OBRIGADA', 'POR_FAVOR', 'DESCULPA', 'DESCULPE',
  'TCHAU', 'ADEUS', 'PRAZER', 'PRAZER_EM_CONHECER', 'COM_LICENCA',
  'BEM_VINDO', 'BEM_VINDA', 'PARABENS', 'BOA_SORTE', 'ATE_LOGO',
]);

const COMIDAS_KEYS = new Set([
  'AGUA', 'AGUA_DE_COCO', 'ARROZ', 'ARROZ_DOCE', 'FEIJAO', 'FEIJOADA',
  'PAO', 'PAO_DE_QUEIJO', 'LEITE', 'CAFE', 'CAFE_DA_MANHA', 'CAFEZINHO',
  'SUCO', 'CHA', 'REFRIGERANTE', 'CARNE', 'FRANGO', 'OVO', 'QUEIJO',
  'PRESUNTO', 'MACARRAO', 'PIZZA', 'BOLO', 'BISCOITO', 'BOLACHA',
  'DOCE', 'CHOCOLATE', 'SORVETE', 'ACAI', 'ALIMENTO', 'ALIMENTOS',
  'COMIDA', 'FRUTA', 'MACA', 'BANANA', 'UVA', 'MORANGO', 'MANGA',
  'ABACAXI', 'MELANCIA', 'LIMAO', 'PERA', 'MAMAO', 'ABACATE',
  'TOMATE', 'BATATA', 'BATATA_DOCE', 'BATATA_FRITA', 'ALFACE',
  'CENOURA', 'CEBOLA', 'ALHO', 'SALADA', 'SOPA', 'MANTEIGA',
  'ACUCAR', 'SAL', 'MEL', 'PIPOCA', 'SANDUICHE', 'HAMBURGUER',
  'ALMOCO', 'JANTAR', 'LANCHE', 'CERVEJA', 'VINHO', 'FARINHA',
  'IOGURTE', 'AMENDOIM', 'MILHO', 'COCO', 'CHURRASCO', 'COXINHA',
  'PASTEL', 'TAPIOCA', 'PAMONHA', 'MINGAU', 'GELATINA', 'PUDIM',
]);

const CORES_KEYS = new Set([
  'COR', 'CORES', 'AZUL', 'VERMELHO', 'AMARELO', 'VERDE', 'BRANCO',
  'PRETO', 'ROXO', 'ROSA', 'ALARANJADO', 'MARROM', 'CINZA',
  'DOURADO', 'PRATA', 'BEGE', 'VIOLETA', 'LILAS', 'TURQUESA',
]);

const FAMILIA_KEYS = new Set([
  'FAMILIA', 'PAI', 'MAE', 'FILHO', 'FILHA', 'IRMAO', 'IRMA',
  'AVO', 'TIO', 'TIA', 'PRIMO', 'PRIMA', 'SOBRINHO', 'SOBRINHA',
  'NETO', 'NETA', 'MARIDO', 'ESPOSA', 'NAMORADO', 'NAMORADA',
  'AMIGO', 'AMIGA', 'BEBE', 'CRIANCA', 'HOMEM', 'MULHER',
  'PESSOA', 'PESSOAS', 'EU', 'VOCE', 'ELE', 'ELA', 'NOS', 'ELES',
  'CUNHADO', 'CUNHADA', 'SOGRO', 'SOGRA', 'GENRO', 'NORA', 'PADRINHO', 'MADRINHA',
]);

const TEMPO_KEYS = new Set([
  'SEGUNDA_FEIRA', 'TERCA_FEIRA', 'QUARTA_FEIRA', 'QUINTA_FEIRA',
  'SEXTA_FEIRA', 'SABADO', 'DOMINGO', 'HOJE', 'ONTEM', 'AMANHA',
  'DIA', 'NOITE', 'TARDE', 'MANHA', 'SEMANA', 'MES', 'ANO',
  'HORA', 'MINUTO', 'SEGUNDO&TEMPO', 'SEMPRE', 'NUNCA', 'AGORA',
  'DEPOIS', 'ANTES', 'CEDO', 'JANEIRO', 'FEVEREIRO', 'MARCO',
  'ABRIL', 'MAIO', 'JUNHO', 'JULHO', 'AGOSTO', 'SETEMBRO',
  'OUTUBRO', 'NOVEMBRO', 'DEZEMBRO', 'TEMPO', 'ANIVERSARIO',
]);

const ANIMAIS_KEYS = new Set([
  'ANIMAL', 'ANIMAIS', 'CACHORRO', 'CAO', 'GATO', 'PASSARO', 'PASSARINHO',
  'CAVALO', 'VACA', 'BOI', 'PORCO', 'GALINHA', 'GALO', 'PATO',
  'LEAO', 'TIGRE', 'MACACO', 'ELEFANTE', 'COBRA', 'PEIXE',
  'BORBOLETA', 'ABELHA', 'FORMIGA', 'URSO', 'COELHO', 'TARTARUGA',
  'JACARE', 'LOBO', 'RAPOSA', 'VEADO', 'CORUJA', 'PAPAGAIO',
  'SAPO', 'RATO', 'OVELHA', 'CABRA', 'BODE', 'GIRAFA', 'ZEBRA',
  'TUBARAO', 'BALEIA', 'GOLFINHO', 'ARANHA', 'MOSQUITO',
]);

const SAUDE_KEYS = new Set([
  'SAUDE', 'MEDICO', 'MEDICA', 'HOSPITAL', 'REMEDIO', 'DOENTE',
  'DOENCA', 'DOR', 'FEBRE', 'ENFERMEIRO', 'ENFERMEIRA', 'DENTISTA',
  'VACINA', 'CURATIVO', 'EXAME', 'AMBULANCIA', 'CABECA', 'OLHO',
  'OLHOS', 'BOCA', 'NARIZ', 'OUVIDO', 'MAO', 'MAOS', 'CORACAO',
  'BRACO', 'PERNA', 'PE', 'DENTE', 'DENTES', 'BARRIGA', 'COSTAS',
  'SANGUE', 'GRIPE', 'TOSSE', 'ALERGIAS', 'ALERGIA', 'PSICOLOGO',
]);

const LUGARES_KEYS = new Set([
  'CASA', 'ESCOLA', 'FACULDADE', 'UNIVERSIDADE', 'IGREJA', 'BANCO',
  'MERCADO', 'SUPERMERCADO', 'PADARIA', 'FARMACIA', 'RESTAURANTE',
  'PRAIA', 'CIDADE', 'PAIS', 'BRASIL', 'RUA', 'AVENIDA', 'BAIRRO',
  'BANHEIRO', 'COZINHA', 'QUARTO&COMODO', 'SALA', 'TRABALHO',
  'EMPRESA', 'ESCRITORIO', 'BIBLIOTECA', 'PARQUE', 'CINEMA', 'TEATRO',
  'AEROPORTO', 'RODOVIARIA', 'SHOPPING', 'LOJA', 'HOTEL', 'PRACA',
]);

const HIGIENE_KEYS = new Set([
  'HIGIENE', 'BANHO', 'SABONETE', 'SABAO', 'SHAMPOO', 'XAMPU',
  'CONDICIONADOR', 'ESCOVA_DE_DENTE', 'ESCOVA_DENTAL', 'PASTA_DE_DENTE',
  'CREME_DENTAL', 'FIO_DENTAL', 'PAPEL_HIGIENICO', 'TOALHA',
  'DESODORANTE', 'PERFUME', 'CHUVEIRO', 'LIMPEZA', 'LIMPAR',
  'LAVAR_MAOS', 'LAVAR_AS_MAOS', 'FEZES', 'URINA', 'XIXI',
  'FRALDA', 'ALCOOL_GEL', 'CORTAR_UNHA', 'PENTEAR', 'PRIVADA',
  'VASO_SANITARIO',
]);

const VERBOS_KEYS = new Set([
  'COMER', 'BEBER', 'DORMIR', 'ACORDAR', 'ANDAR', 'CORRER',
  'TRABALHAR', 'ESTUDAR', 'APRENDER', 'ENSINAR', 'LER', 'ESCREVER',
  'FALAR', 'OUVIR', 'VER', 'OLHAR', 'IR', 'VIR', 'VOLTAR',
  'GOSTAR', 'AMAR', 'AJUDAR', 'PRECISAR', 'QUERER', 'PODER',
  'SABER', 'ENTENDER', 'COMPREENDER', 'ESPERAR', 'DAR', 'PEGAR',
  'FAZER', 'CONHECER', 'MORAR', 'VIVER', 'BRINCAR', 'SORRIR',
  'CHORAR', 'PERGUNTAR', 'RESPONDER', 'PENSAR', 'LEMBRAR', 'ESQUECER',
  'ABRIR', 'FECHAR', 'SENTAR', 'LEVANTAR', 'COMPRAR', 'VENDER',
  'PAGAR', 'VIAJAR', 'DIRIGIR', 'CANTAR', 'DANCAR', 'DESENHAR',
]);

function normalizeGlossKey(raw: string): string {
  return normalizePortuguese(raw)
    .toUpperCase()
    .replace(/[-\s]+/g, '_');
}

export function classifyDictionaryCategory(
  gloss: string,
  curated?: LibrasSign
): DictionaryCategoryId {
  const upperRaw = gloss.trim().toUpperCase();
  const [rawBasePart] = upperRaw.split('&');
  const fullNorm = normalizeGlossKey(upperRaw);
  const [basePart, sensePart] = fullNorm.split('&');

  // 1. Alfabeto manual
  if (/^[A-ZÇ]$/.test(upperRaw) || curated?.category === 'alfabeto') {
    return 'alfabeto';
  }

  // 2. Números ordinais (check days of week & homographs before ordinals)
  if (TEMPO_KEYS.has(basePart) || TEMPO_KEYS.has(fullNorm)) {
    return 'tempo';
  }

  if (
    !ORDINAL_EXCLUDED_GLOSSES.has(fullNorm) &&
    !ORDINAL_EXCLUDED_GLOSSES.has(basePart) &&
    (/^\d+[ºª°]/.test(upperRaw) ||
      (basePart in ORDINAL_RANK &&
        (!sensePart || sensePart === 'ORDINAL' || sensePart === 'SEQUENCIA' || sensePart === 'INICIAR')) ||
      fullNorm.endsWith('_SEQUENCIA') && basePart.split('_')[0] in ORDINAL_RANK)
  ) {
    return 'numeros-ordinais';
  }

  // 3. Números cardinais
  if (
    !CARDINAL_EXCLUDED_GLOSSES.has(fullNorm) &&
    !CARDINAL_EXCLUDED_GLOSSES.has(basePart) &&
    (/^\d+$/.test(upperRaw) ||
      curated?.category === 'numeros' ||
      (basePart in CARDINAL_RANK && (!sensePart || sensePart === 'NUMERO')))
  ) {
    return 'numeros-cardinais';
  }

  // 4. Cumprimentos
  if (
    curated?.category === 'cumprimentos' ||
    CUMPRIMENTOS_KEYS.has(basePart) ||
    CUMPRIMENTOS_KEYS.has(fullNorm)
  ) {
    return 'cumprimentos';
  }

  // 5. Cores (handle LARANJA&COR / LARANJA before Comidas)
  if (
    curated?.category === 'cores' ||
    fullNorm === 'LARANJA&COR' ||
    CORES_KEYS.has(basePart)
  ) {
    return 'cores';
  }

  // 5b. Higiene (check accented COCÔ before Comidas so COCÔ never matches COCO = coconut)
  if (
    rawBasePart === 'COCÔ' ||
    rawBasePart.startsWith('COCÔ_') ||
    sensePart === 'FEZES' ||
    sensePart === 'HIGIENE' ||
    HIGIENE_KEYS.has(fullNorm) ||
    HIGIENE_KEYS.has(basePart)
  ) {
    return 'higiene';
  }

  // 6. Comidas e Bebidas
  if (
    fullNorm === 'LARANJA&FRUTA' ||
    fullNorm === 'ACAI&FRUTA' ||
    fullNorm === 'BALA&DOCE' ||
    fullNorm === 'BOLA&SORVETE' ||
    fullNorm === 'BOMBOM&CHOCOLATE' ||
    fullNorm === 'BARRA&CHOCOLATE' ||
    fullNorm === 'PEIXE&ALIMENTO' ||
    COMIDAS_KEYS.has(basePart) ||
    COMIDAS_KEYS.has(fullNorm)
  ) {
    return 'comidas';
  }

  // 7. Animais
  if (
    fullNorm === 'PEIXE&ANIMAL' ||
    fullNorm === 'ANIMAL&ESTIMACAO' ||
    (ANIMAIS_KEYS.has(basePart) && sensePart !== 'ALIMENTO')
  ) {
    return 'animais';
  }

  // 8. Família e Pessoas
  if (curated?.category === 'familia' || FAMILIA_KEYS.has(basePart)) {
    return 'familia';
  }

  // 9. Saúde e Corpo
  if (curated?.category === 'saude' || SAUDE_KEYS.has(basePart)) {
    return 'saude';
  }

  // 10. Lugares
  if (LUGARES_KEYS.has(fullNorm) || LUGARES_KEYS.has(basePart)) {
    return 'lugares';
  }

  // 11. Verbos e Ações
  if (curated?.category === 'verbos' || VERBOS_KEYS.has(basePart)) {
    return 'verbos';
  }

  return 'outros';
}

export function getCategorySortRank(
  category: DictionaryCategoryId,
  gloss: string
): number | null {
  const upper = gloss.trim().toUpperCase();
  const fullNorm = normalizeGlossKey(upper);
  const basePart = fullNorm.split('&')[0];

  if (category === 'alfabeto') {
    if (upper === 'Ç') return 'C'.charCodeAt(0) + 0.5;
    if (upper.length === 1) return upper.charCodeAt(0);
    return 1000;
  }

  if (category === 'numeros-cardinais') {
    if (basePart in CARDINAL_RANK) return CARDINAL_RANK[basePart];
    const num = Number(upper);
    if (!Number.isNaN(num)) return num;
    return 1e12;
  }

  if (category === 'numeros-ordinais') {
    const firstWord = basePart.split('_')[0];
    if (basePart in ORDINAL_RANK) return ORDINAL_RANK[basePart];
    if (firstWord in ORDINAL_RANK) return ORDINAL_RANK[firstWord] + 0.5;
    return 1e12;
  }

  return null;
}
