// 臻粼漢字 v6.0 완성본
// jinrin-hanja2 → App.js 전체 교체
// ⚠️ YOUR_API_KEY 를 실제 Anthropic API 키로 교체하세요

import { useState, useRef, useEffect } from "react";
import {
  View, Text, ScrollView, TouchableOpacity,
  StyleSheet, ActivityIndicator, Animated,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";

const ANTHROPIC_API_KEY = "";

// ── 저장 키 ───────────────────────────────────────────────
const SK = {
  DISCOVERED:   "hanja_discovered_v1",
  MISSION_PROG: "hanja_mission_progress_v1",
};
async function saveData(key, value) {
  try { await AsyncStorage.setItem(key, JSON.stringify(value)); } catch(e) {}
}
async function loadData(key, fallback) {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw !== null ? JSON.parse(raw) : fallback;
  } catch(e) { return fallback; }
}

// ── Claude API ────────────────────────────────────────────
async function askClaude(prompt) {
  try {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method:"POST",
      headers:{
        "Content-Type":"application/json",
        "x-api-key": ANTHROPIC_API_KEY,
        "anthropic-version":"2023-06-01",
      },
      body: JSON.stringify({
        model:"claude-haiku-4-5-20251001",
        max_tokens:120,
        messages:[{ role:"user", content:prompt }],
      }),
    });
    const data = await res.json();
    return data.content?.[0]?.text?.trim() || null;
  } catch { return null; }
}
async function getAICreative(meanings) {
  return await askClaude(
    `당신은 어린이 한자 선생님이에요. `+
    `초등학생에게 "${meanings.join(" + ")}"이(가) 합쳐졌을 때 어떤 상상력 넘치는 뜻이 될 수 있는지 `+
    `1~2문장으로 따뜻하고 재미있게 설명해줘. "틀렸다"는 표현은 절대 쓰지 말고, `+
    `상상력을 칭찬하면서 뜻을 만들어줘. 이모지 1개만 문장 끝에 붙여줘.`
  );
}
async function getAIDeepExplain(char, mn, story) {
  return await askClaude(
    `당신은 어린이 한자 선생님이에요. 한자 "${char}"(뜻: ${mn})에 대해 `+
    `초등학생이 흥미로워할 추가 이야기를 2~3문장으로 해줘. `+
    `기본 설명(${story})과 겹치지 않는 내용으로, 실생활 예시나 재미있는 사실을 포함해줘. `+
    `어렵지 않고 친근한 말투로, 이모지 1~2개 사용.`
  );
}

// ── 색상 ─────────────────────────────────────────────────
const CC = {
  human:   { bg:"#FFF0E6", bd:"#E8A87C", tx:"#8B4513" },
  nature:  { bg:"#E6F5EE", bd:"#5DCAA5", tx:"#0F6E56" },
  action:  { bg:"#FEF0ED", bd:"#F0997B", tx:"#993C1D" },
  object:  { bg:"#F0EFFE", bd:"#AFA9EC", tx:"#3C3489" },
  abstract:{ bg:"#F5F0FE", bd:"#CEB9F0", tx:"#534AB7" },
  house:   { bg:"#FFF8E6", bd:"#E8C97C", tx:"#7A5C00" },
  speech:  { bg:"#E6F0FF", bd:"#7CA8E8", tx:"#1A4080" },
  plant:   { bg:"#EDFAE6", bd:"#6DC85A", tx:"#2A6B1A" },
  textile: { bg:"#FAE6F5", bd:"#C87CC8", tx:"#6B1A6B" },
  food:    { bg:"#FFF0F0", bd:"#E87C7C", tx:"#801A1A" },
  body:    { bg:"#F0FFF8", bd:"#5ABFA0", tx:"#1A6B50" },
  animal:  { bg:"#FFF0FB", bd:"#D97CC8", tx:"#7A1A6B" },
  tool:    { bg:"#F0F4FF", bd:"#7C9AE8", tx:"#1A3480" },
  time:    { bg:"#FFF8F0", bd:"#E8C07C", tx:"#7A4C00" },
};
const CAT_LABEL = {
  human:"사람", nature:"자연", action:"동작", object:"사물",
  abstract:"추상", house:"집", speech:"말", plant:"식물",
  textile:"실", food:"음식", body:"신체",
  animal:"동물", tool:"도구", time:"시간·장소",
};
const TYPE_COLOR = {
  "회의자":{ bg:"#E6F5EE", tx:"#0F6E56", bd:"#5DCAA5" },
  "형성자":{ bg:"#EEF0FF", tx:"#3344AA", bd:"#99AAEE" },
  "상형자":{ bg:"#FFF8E6", tx:"#7A5C00", bd:"#E8C97C" },
  "지사자":{ bg:"#F5F0FE", tx:"#534AB7", bd:"#CEB9F0" },
};

// ── 블록 데이터 (53개) ────────────────────────────────────
const RADICALS = [
  { id:"person",    symbol:"人", meaning:"사람",      cat:"human",   variants:[{ symbol:"亻", name:"인변",     pos:"left"    }] },
  { id:"woman",     symbol:"女", meaning:"여자",      cat:"human",   variants:[] },
  { id:"child",     symbol:"子", meaning:"아이",      cat:"human",   variants:[] },
  { id:"heart",     symbol:"心", meaning:"마음",      cat:"human",   variants:[{ symbol:"忄", name:"심방변",   pos:"left"    }] },
  { id:"hand",      symbol:"手", meaning:"손",        cat:"action",  variants:[{ symbol:"扌", name:"재방변",   pos:"left"    }] },
  { id:"power",     symbol:"力", meaning:"힘",        cat:"action",  variants:[] },
  { id:"stop",      symbol:"止", meaning:"그치다",    cat:"action",  variants:[] },
  { id:"tree",      symbol:"木", meaning:"나무",      cat:"nature",  variants:[] },
  { id:"sun",       symbol:"日", meaning:"해",        cat:"nature",  variants:[] },
  { id:"moon",      symbol:"月", meaning:"달",        cat:"nature",  variants:[] },
  { id:"mountain",  symbol:"山", meaning:"산",        cat:"nature",  variants:[] },
  { id:"water",     symbol:"水", meaning:"물",        cat:"nature",  variants:[{ symbol:"氵", name:"삼수변",   pos:"left"    }] },
  { id:"fire",      symbol:"火", meaning:"불",        cat:"nature",  variants:[{ symbol:"灬", name:"연화발",   pos:"bottom"  }] },
  { id:"earth",     symbol:"土", meaning:"흙",        cat:"nature",  variants:[] },
  { id:"gold",      symbol:"金", meaning:"쇠",        cat:"nature",  variants:[] },
  { id:"mouth",     symbol:"口", meaning:"입",        cat:"object",  variants:[] },
  { id:"field",     symbol:"田", meaning:"밭",        cat:"object",  variants:[] },
  { id:"big",       symbol:"大", meaning:"크다",      cat:"abstract",variants:[] },
  { id:"small",     symbol:"小", meaning:"작다",      cat:"abstract",variants:[] },
  { id:"king",      symbol:"王", meaning:"임금",      cat:"abstract",variants:[] },
  { id:"every",     symbol:"每", meaning:"매양",      cat:"abstract",variants:[] },
  { id:"work",      symbol:"工", meaning:"장인",      cat:"abstract",variants:[] },
  { id:"one",       symbol:"一", meaning:"하나",      cat:"abstract",variants:[] },
  { id:"correct",   symbol:"正", meaning:"바르다",    cat:"abstract",variants:[] },
  { id:"also",      symbol:"也", meaning:"어조사",    cat:"abstract",variants:[] },
  { id:"roof",      symbol:"宀", meaning:"집",        cat:"house",   variants:[] },
  { id:"speech",    symbol:"言", meaning:"말",        cat:"speech",  variants:[{ symbol:"訁", name:"말씀언변", pos:"left"    }] },
  { id:"silk",      symbol:"糸", meaning:"실",        cat:"textile", variants:[{ symbol:"糹", name:"실사변",   pos:"left"    }] },
  { id:"grass",     symbol:"艸", meaning:"풀",        cat:"plant",   variants:[{ symbol:"艹", name:"초두머리", pos:"top"     }] },
  { id:"show",      symbol:"示", meaning:"보이다",    cat:"abstract",variants:[{ symbol:"礻", name:"보일시변", pos:"left"    }] },
  { id:"eye",       symbol:"目", meaning:"눈",        cat:"body",    variants:[] },
  { id:"white",     symbol:"白", meaning:"흰",        cat:"abstract",variants:[] },
  { id:"foot",      symbol:"足", meaning:"발",        cat:"body",    variants:[] },
  { id:"eat",       symbol:"食", meaning:"먹다",      cat:"food",    variants:[{ symbol:"飠", name:"밥식변",   pos:"left"    }] },
  { id:"horse",     symbol:"馬", meaning:"말",        cat:"animal",  variants:[{ symbol:"馬", name:"말마변",   pos:"left"    }] },
  { id:"fish",      symbol:"魚", meaning:"물고기",    cat:"animal",  variants:[{ symbol:"魚", name:"어변",     pos:"left"    }] },
  { id:"bird",      symbol:"鳥", meaning:"새",        cat:"animal",  variants:[{ symbol:"隹", name:"새추변",   pos:"top"     }] },
  { id:"dog",       symbol:"犬", meaning:"개",        cat:"animal",  variants:[{ symbol:"犭", name:"견변",     pos:"left"    }] },
  { id:"cart",      symbol:"車", meaning:"수레",      cat:"tool",    variants:[{ symbol:"車", name:"수레거변", pos:"left"    }] },
  { id:"knife",     symbol:"刀", meaning:"칼",        cat:"tool",    variants:[{ symbol:"刂", name:"선칼도방", pos:"right"   }] },
  { id:"bow",       symbol:"弓", meaning:"활",        cat:"tool",    variants:[] },
  { id:"arrow",     symbol:"矢", meaning:"화살",      cat:"tool",    variants:[] },
  { id:"ear",       symbol:"耳", meaning:"귀",        cat:"body",    variants:[{ symbol:"耳", name:"귀이변",   pos:"left"    }] },
  { id:"self",      symbol:"自", meaning:"코·스스로", cat:"body",    variants:[] },
  { id:"tooth",     symbol:"齒", meaning:"이·나이",   cat:"body",    variants:[] },
  { id:"bone",      symbol:"骨", meaning:"뼈",        cat:"body",    variants:[{ symbol:"骨", name:"뼈골변",   pos:"left"    }] },
  { id:"gate",      symbol:"門", meaning:"문",        cat:"tool",    variants:[{ symbol:"門", name:"문문변",   pos:"outside" }] },
  { id:"evening",   symbol:"夕", meaning:"저녁",      cat:"nature",  variants:[] },
  { id:"year",      symbol:"年", meaning:"해·연",     cat:"time",    variants:[] },
  { id:"direction", symbol:"方", meaning:"방향",      cat:"time",    variants:[{ symbol:"方", name:"모방변",   pos:"left"    }] },
  // v6.0 신규 3개
  { id:"slash",     symbol:"丿", meaning:"삐침",      cat:"abstract",variants:[] },
  { id:"ten",       symbol:"十", meaning:"열",        cat:"abstract",variants:[] },
  { id:"rice",      symbol:"禾", meaning:"벼",        cat:"plant",   variants:[] },
];
const RMAP = Object.fromEntries(RADICALS.map(r => [r.id, r]));

// ── 한자 데이터 ───────────────────────────────────────────
const CHARACTERS = [
  // ══ 8급 상형자 ══
  { char:"人", rd:"인", mn:"사람",      type:"상형자", comp:["person"],            st:"compound",   vt:{}, ts:null, lv:"8급", story:"사람(人)이 두 다리로 서 있는 모습이에요!" },
  { char:"大", rd:"대", mn:"크다",      type:"상형자", comp:["big"],               st:"compound",   vt:{}, ts:null, lv:"8급", story:"사람(人)이 두 팔을 활짝 벌린 모습이 크다(大)예요!" },
  { char:"小", rd:"소", mn:"작다",      type:"상형자", comp:["small"],             st:"compound",   vt:{}, ts:null, lv:"8급", story:"가운데 점과 양 옆 점 — 작은 것이 모인 작다(小)예요!" },
  { char:"山", rd:"산", mn:"산",        type:"상형자", comp:["mountain"],          st:"compound",   vt:{}, ts:null, lv:"8급", story:"세 봉우리가 솟아 있는 산(山)의 모습이에요!" },
  { char:"水", rd:"수", mn:"물",        type:"상형자", comp:["water"],             st:"compound",   vt:{}, ts:null, lv:"8급", story:"물(水)이 흐르는 모양을 그린 글자예요!" },
  { char:"火", rd:"화", mn:"불",        type:"상형자", comp:["fire"],              st:"compound",   vt:{}, ts:null, lv:"8급", story:"불꽃이 타오르는 모습을 그린 불(火)이에요!" },
  { char:"木", rd:"목", mn:"나무",      type:"상형자", comp:["tree"],              st:"compound",   vt:{}, ts:null, lv:"8급", story:"나무(木)의 뿌리·줄기·가지를 그린 모습이에요!" },
  { char:"土", rd:"토", mn:"흙",        type:"상형자", comp:["earth"],             st:"compound",   vt:{}, ts:null, lv:"8급", story:"땅 위에 흙이 쌓인 모습을 그린 흙(土)이에요!" },
  { char:"日", rd:"일", mn:"해·날",    type:"상형자", comp:["sun"],               st:"compound",   vt:{}, ts:null, lv:"8급", story:"둥근 해(日) 안에 점이 있는 모습이에요!" },
  { char:"月", rd:"월", mn:"달",        type:"상형자", comp:["moon"],              st:"compound",   vt:{}, ts:null, lv:"8급", story:"초승달(月)의 모양을 그린 글자예요!" },
  { char:"口", rd:"구", mn:"입",        type:"상형자", comp:["mouth"],             st:"compound",   vt:{}, ts:null, lv:"8급", story:"입(口)의 모양을 그린 글자예요!" },
  // ══ 8급 지사자 ══
  { char:"一", rd:"일", mn:"하나",      type:"지사자", comp:["one"],               st:"compound",   vt:{}, ts:null, lv:"8급", story:"선 하나(一)가 바로 숫자 하나예요!" },
  { char:"二", rd:"이", mn:"둘",        type:"지사자", comp:["one","one"],         st:"top-bottom", vt:{}, ts:null, lv:"8급", story:"선 하나(一)에 선 하나(一)를 더하면 둘(二)이에요!" },
  { char:"三", rd:"삼", mn:"셋",        type:"지사자", comp:["one","one","one"],   st:"compound",   vt:{}, ts:null, lv:"8급", story:"선 세 개(一一一)를 쌓으면 셋(三)이에요!" },
  { char:"本", rd:"본", mn:"근본",      type:"지사자", comp:["tree","one"],        st:"top-bottom", vt:{}, ts:null, lv:"8급", story:"나무(木) 아래 선(一)을 그어 뿌리가 근본임을 나타내요!" },
  { char:"末", rd:"말", mn:"끝",        type:"지사자", comp:["one","tree"],        st:"top-bottom", vt:{}, ts:null, lv:"8급", story:"나무(木) 위에 선(一)을 그어 꼭대기 끝을 나타내요!" },
  { char:"天", rd:"천", mn:"하늘",      type:"지사자", comp:["one","big"],         st:"top-bottom", vt:{}, ts:null, lv:"8급", story:"사람(大) 머리 위로 넓게 펼쳐진 하늘(一)이에요!" },
  { char:"百", rd:"백", mn:"백",        type:"지사자", comp:["one","white"],       st:"top-bottom", vt:{}, ts:null, lv:"8급", story:"하나(一)에 흰(白)을 더하면 숫자 백(百)이에요!" },
  // ══ 8급 숫자 (v6.0 추가) ══
  { char:"四", rd:"사", mn:"넷",        type:"상형자", comp:["mouth"],             st:"compound",   vt:{}, ts:null, lv:"8급", story:"네모난 입(口) 안에 두 획이 들어간 넷(四)이에요!" },
  { char:"五", rd:"오", mn:"다섯",      type:"지사자", comp:["one","work"],        st:"top-bottom", vt:{}, ts:null, lv:"8급", story:"하늘(一)과 땅 사이 다섯 손가락(工)을 펼친 다섯(五)이에요!" },
  { char:"六", rd:"육", mn:"여섯",      type:"지사자", comp:["one","slash"],       st:"top-bottom", vt:{}, ts:null, lv:"8급", story:"위에 점과 삐침(丿)이 양쪽으로 벌어진 여섯(六)이에요!" },
  { char:"七", rd:"칠", mn:"일곱",      type:"지사자", comp:["slash","one"],       st:"compound",   vt:{}, ts:null, lv:"8급", story:"가로선(一)을 삐침(丿)이 가르는 모습이 일곱(七)이에요!" },
  { char:"八", rd:"팔", mn:"여덟",      type:"상형자", comp:["slash","slash"],     st:"left-right", vt:{}, ts:null, lv:"8급", story:"두 삐침(丿)이 양쪽으로 벌어지는 여덟(八)이에요!" },
  { char:"九", rd:"구", mn:"아홉",      type:"상형자", comp:["slash","one"],       st:"compound",   vt:{}, ts:null, lv:"8급", story:"팔꿈치를 구부린 아홉 손가락 모양 — 아홉(九)이에요!" },
  { char:"十", rd:"십", mn:"열",        type:"지사자", comp:["ten"],               st:"compound",   vt:{}, ts:null, lv:"8급", story:"가로와 세로가 완전히 만나는 열(十)이에요!" },
  { char:"千", rd:"천", mn:"일천",      type:"지사자", comp:["slash","ten"],       st:"top-bottom", vt:{}, ts:null, lv:"8급", story:"삐침(丿) 아래 열(十) — 아주 큰 숫자 천(千)이에요!" },
  // ══ 8급 회의자 ══
  { char:"休", rd:"휴", mn:"쉬다",      type:"회의자", comp:["person","tree"],     st:"left-right", vt:{person:"亻"}, ts:"人이 木 왼쪽에 붙으며 亻(인변)으로 변신!", lv:"8급", story:"사람(人)이 나무(木)에 기대 쉬는 모습이에요!" },
  { char:"明", rd:"명", mn:"밝다",      type:"회의자", comp:["sun","moon"],        st:"left-right", vt:{}, ts:null, lv:"8급", story:"해(日)와 달(月)이 함께 있으니 온 세상이 밝아요!" },
  { char:"男", rd:"남", mn:"사내",      type:"회의자", comp:["field","power"],     st:"top-bottom", vt:{}, ts:null, lv:"8급", story:"밭(田)에서 힘(力)을 써서 일하는 모습이에요!" },
  { char:"好", rd:"호", mn:"좋다",      type:"회의자", comp:["woman","child"],     st:"left-right", vt:{}, ts:null, lv:"8급", story:"엄마(女)가 아이(子)를 꼭 안은 모습이에요!" },
  { char:"林", rd:"림", mn:"수풀",      type:"회의자", comp:["tree","tree"],       st:"left-right", vt:{}, ts:null, lv:"8급", story:"나무(木) 두 그루가 나란히 있으면 수풀이에요!" },
  { char:"森", rd:"삼", mn:"숲",        type:"회의자", comp:["tree","tree","tree"],st:"compound",   vt:{}, ts:null, lv:"8급", story:"나무(木) 세 그루가 모이면 빽빽한 숲이에요!" },
  { char:"炎", rd:"염", mn:"불꽃",      type:"회의자", comp:["fire","fire"],       st:"top-bottom", vt:{}, ts:null, lv:"8급", story:"불(火)이 두 개 겹치면 더 활활 타오르는 불꽃이에요!" },
  { char:"昌", rd:"창", mn:"번성하다",  type:"회의자", comp:["sun","sun"],         st:"top-bottom", vt:{}, ts:null, lv:"8급", story:"해(日)가 두 개 겹치면 더욱 빛나고 번성하는 모습이에요!" },
  { char:"東", rd:"동", mn:"동쪽",      type:"회의자", comp:["tree","sun"],        st:"left-right", vt:{}, ts:null, lv:"8급", story:"나무(木) 사이로 해(日)가 떠오르는 동쪽 아침이에요!" },
  { char:"早", rd:"조", mn:"이르다",    type:"회의자", comp:["sun","one"],         st:"top-bottom", vt:{}, ts:null, lv:"8급", story:"해(日)가 땅(一) 위로 막 떠오르는 이른 아침이에요!" },
  { char:"尖", rd:"첨", mn:"뾰족하다",  type:"회의자", comp:["small","big"],       st:"top-bottom", vt:{}, ts:null, lv:"8급", story:"위는 작고(小) 아래는 큰(大) 뾰족한 모습이에요!" },
  { char:"兄", rd:"형", mn:"형·맏이",  type:"회의자", comp:["mouth","person"],    st:"top-bottom", vt:{}, ts:null, lv:"8급", story:"입(口)으로 말하는 사람(人) — 말로 이끄는 맏이(형)예요!" },
  { char:"思", rd:"사", mn:"생각하다",  type:"회의자", comp:["eye","heart"],       st:"top-bottom", vt:{}, ts:null, lv:"8급", story:"눈(目)으로 보고 마음(心)으로 생각하는 모습이에요!" },
  { char:"看", rd:"간", mn:"보다",      type:"회의자", comp:["hand","eye"],        st:"top-bottom", vt:{}, ts:null, lv:"8급", story:"손(手)을 이마에 얹고 눈(目)으로 멀리 바라보는 모습이에요!" },
  { char:"相", rd:"상", mn:"서로",      type:"회의자", comp:["tree","eye"],        st:"left-right", vt:{}, ts:null, lv:"8급", story:"나무(木) 옆에서 눈(目)으로 서로를 바라보는 모습이에요!" },
  { char:"泉", rd:"천", mn:"샘",        type:"회의자", comp:["white","water"],     st:"top-bottom", vt:{}, ts:null, lv:"8급", story:"흰(白) 바위에서 물(水)이 솟아나는 샘이에요!" },
  { char:"正", rd:"정", mn:"바르다",    type:"회의자", comp:["one","stop"],        st:"top-bottom", vt:{}, ts:null, lv:"8급", story:"하나의 원칙(一)을 향해 발(止)로 곧게 나아가는 모습이에요!" },
  { char:"是", rd:"시", mn:"옳다",      type:"회의자", comp:["sun","correct"],     st:"top-bottom", vt:{}, ts:null, lv:"8급", story:"해(日)처럼 바르고(正) 올곧은 것이 옳은 거예요!" },
  { char:"安", rd:"안", mn:"편안하다",  type:"회의자", comp:["roof","woman"],      st:"top-bottom", vt:{}, ts:null, lv:"8급", story:"집(宀) 안에 여자(女)가 있으니 편안한 모습이에요!" },
  { char:"字", rd:"자", mn:"글자",      type:"회의자", comp:["roof","child"],      st:"top-bottom", vt:{}, ts:null, lv:"8급", story:"집(宀) 안에서 아이(子)가 글을 배우는 모습이에요!" },
  { char:"仙", rd:"선", mn:"신선",      type:"회의자", comp:["person","mountain"], st:"left-right", vt:{person:"亻"}, ts:"人이 山 왼쪽에 붙으니 亻(인변)으로 변신!", lv:"8급", story:"사람(人)이 산(山) 위에 사는 신선이에요!" },
  { char:"名", rd:"명", mn:"이름",      type:"회의자", comp:["moon","mouth"],      st:"top-bottom", vt:{}, ts:null, lv:"8급", story:"어두운 밤(夕·月)에 입(口)으로 자기 이름을 말하는 모습이에요!" },
  { char:"多", rd:"다", mn:"많다",      type:"회의자", comp:["moon","moon"],       st:"top-bottom", vt:{}, ts:null, lv:"8급", story:"저녁(夕)이 두 개 겹치면 많은 날이 쌓이는 모습이에요!" },
  { char:"花", rd:"화", mn:"꽃",        type:"회의자", comp:["grass","person"],    st:"top-bottom", vt:{grass:"艹"}, ts:"艸가 위에 붙으며 艹(초두머리)로 변신!", lv:"8급", story:"풀(艸) 위에 피어오른 꽃이에요!" },
  { char:"草", rd:"초", mn:"풀",        type:"회의자", comp:["grass","sun"],       st:"top-bottom", vt:{grass:"艹"}, ts:"艸가 위에 붙으며 艹(초두머리)로 변신!", lv:"8급", story:"햇빛(日) 아래서 자라는 풀(艸)이에요!" },
  { char:"弟", rd:"제", mn:"동생",      type:"회의자", comp:["bow","arrow"],       st:"compound",   vt:{}, ts:null, lv:"8급", story:"활(弓)에 화살(矢)을 순서대로 올리듯, 순서가 있는 동생이에요!" },
  { char:"外", rd:"외", mn:"바깥",      type:"회의자", comp:["evening","moon"],    st:"left-right", vt:{}, ts:null, lv:"8급", story:"저녁(夕)이 되면 집 밖(月·어둠)으로 나가는 모습이에요!" },
  // ══ 8급 형성자 ══
  { char:"校", rd:"교", mn:"학교",      type:"형성자", comp:["tree","white"],      st:"left-right", vt:{}, ts:null, lv:"8급", phonetic:"white",  story:"나무(木)와 섞을 교(交→교)가 합쳐진 학교예요!" },
  { char:"室", rd:"실", mn:"방",        type:"형성자", comp:["roof","stop"],       st:"top-bottom", vt:{}, ts:null, lv:"8급", phonetic:"stop",   story:"집(宀)과 이를 至(실→실)이 합쳐진 방이에요!" },
  { char:"家", rd:"가", mn:"집",        type:"형성자", comp:["roof","field"],      st:"top-bottom", vt:{}, ts:null, lv:"8급", phonetic:"field",  story:"집(宀) 안에 돼지(豕)를 키우는 집이에요!" },
  { char:"空", rd:"공", mn:"비다·하늘", type:"형성자", comp:["roof","work"],       st:"top-bottom", vt:{}, ts:null, lv:"8급", phonetic:"work",   story:"구멍(穴) 안에 장인(工→공)이 파낸 빈 공간이에요!" },
  { char:"江", rd:"강", mn:"강",        type:"형성자", comp:["water","work"],      st:"left-right", vt:{water:"氵"}, ts:"水가 왼쪽에 붙으며 氵(삼수변)으로 변신!", lv:"8급", phonetic:"work", story:"물(氵)과 장인 공(工→강)이 합쳐진 강이에요!" },
  // ══ v6.0 재미있는 조합 ══
  { char:"圭", rd:"규", mn:"홀·상서롭다",        type:"회의자", comp:["earth","earth"],          st:"top-bottom", vt:{}, ts:null, lv:"6급", story:"흙(土) 두 개를 쌓으면 왕이 쥐는 옥 홀(圭)이에요! 상서로운 뜻이 있어요." },
  { char:"垚", rd:"요", mn:"흙이 높이 쌓인 모양", type:"회의자", comp:["earth","earth","earth"],   st:"compound",   vt:{}, ts:null, lv:"6급", story:"흙(土) 세 개가 산처럼 솟은 모습(垚)! 堯(요임금)의 윗부분이에요." },
  { char:"奎", rd:"규", mn:"별 이름·문장",        type:"회의자", comp:["big","earth","earth"],     st:"top-bottom", vt:{}, ts:null, lv:"6급", story:"큰(大) 흙(土+土) 위에 빛나는 별 — 문장을 담당하는 별 奎星(규성)이에요!" },
  { char:"田", rd:"전", mn:"밭(口+十 조합)",      type:"회의자", comp:["mouth","ten"],            st:"compound",   vt:{}, ts:null, lv:"8급", story:"네모 논(口) 안에 십자(十) 논두렁 — 口+十으로 밭(田)을 만들었어요!" },
  // ══ v6.0 丿 활용 한자 ══
  { char:"生", rd:"생", mn:"나다·살다",  type:"상형자", comp:["slash","earth"],     st:"top-bottom", vt:{}, ts:null, lv:"8급", story:"흙(土) 위로 새싹이 삐침처럼 솟아나는 나다(生)예요!" },
  { char:"午", rd:"오", mn:"낮·오(午)", type:"상형자", comp:["slash","ten"],       st:"top-bottom", vt:{}, ts:null, lv:"7급", story:"삐침(丿)과 열(十)이 합쳐진 낮 12시 — 해가 가장 높은 시간이에요!" },
  { char:"牛", rd:"우", mn:"소",        type:"상형자", comp:["slash","ten"],       st:"compound",   vt:{}, ts:null, lv:"7급", story:"소의 뿔(丿)과 몸통(十)을 그린 소(牛)예요!" },
  { char:"失", rd:"실", mn:"잃다",      type:"회의자", comp:["slash","big"],       st:"top-bottom", vt:{}, ts:null, lv:"7급", story:"손에서 무언가가 삐침(丿)처럼 빠져나가는 잃다(失)예요!" },
  { char:"太", rd:"태", mn:"크다·매우", type:"지사자", comp:["big","slash"],       st:"compound",   vt:{}, ts:null, lv:"7급", story:"크다(大) 아래 점(丶)이 하나 더 — 더욱 크다(太)예요!" },
  { char:"禾", rd:"화", mn:"벼",        type:"상형자", comp:["slash","tree"],      st:"top-bottom", vt:{}, ts:null, lv:"7급", story:"나무(木) 위에 이삭이 삐침처럼 고개 숙인 벼(禾)예요!" },
  // ══ v6.0 禾 활용 ══
  { char:"和", rd:"화", mn:"화목하다",  type:"형성자", comp:["rice","mouth"],      st:"left-right", vt:{}, ts:null, lv:"6급", phonetic:"rice", story:"벼(禾)와 입(口) — 밥을 함께 먹으니 화목해요(和)!" },
  { char:"秋", rd:"추", mn:"가을",      type:"회의자", comp:["rice","fire"],       st:"left-right", vt:{}, ts:null, lv:"7급", story:"벼(禾)를 불(火)에 말리는 계절 — 가을(秋)이에요!" },
  { char:"萬", rd:"만", mn:"일만",      type:"상형자", comp:["grass","one"],       st:"top-bottom", vt:{grass:"艹"}, ts:"艸가 위에 붙으며 艹(초두머리)로 변신!", lv:"7급", story:"풀(艸)이 온 들판에 가득 — 셀 수 없이 많은 만(萬)이에요!" },
  // ══ 7급 ══
  { char:"從", rd:"종", mn:"따르다",    type:"회의자", comp:["person","person"],   st:"left-right", vt:{}, ts:null, lv:"7급", story:"사람(人) 뒤에 사람(人)이 따라가는 모습이에요!" },
  { char:"伏", rd:"복", mn:"엎드리다",  type:"회의자", comp:["person","dog"],      st:"left-right", vt:{person:"亻"}, ts:"人이 왼쪽에 붙으며 亻(인변)으로 변신!", lv:"7급", story:"사람(亻) 옆에 개(犬)가 납작 엎드린 모습이에요!" },
  { char:"住", rd:"주", mn:"살다",      type:"형성자", comp:["person","king"],     st:"left-right", vt:{person:"亻"}, ts:"人이 王 왼쪽에 붙으며 亻(인변)으로 변신!", lv:"7급", phonetic:"king", story:"사람(亻)이 주인(王→주)처럼 한 곳에 머물러요!" },
  { char:"作", rd:"작", mn:"만들다",    type:"형성자", comp:["person","work"],     st:"left-right", vt:{person:"亻"}, ts:"人이 왼쪽에 붙으며 亻(인변)으로 변신!", lv:"7급", phonetic:"work", story:"사람(亻)이 장인처럼 뭔가를 만드는(工→작) 모습이에요!" },
  { char:"信", rd:"신", mn:"믿다",      type:"회의자", comp:["person","speech"],   st:"left-right", vt:{person:"亻"}, ts:"人이 왼쪽에 붙으며 亻(인변)으로 변신!", lv:"7급", story:"사람(亻)의 말(言)은 믿을 수 있어야 해요!" },
  { char:"海", rd:"해", mn:"바다",      type:"형성자", comp:["water","every"],     st:"left-right", vt:{water:"氵"}, ts:"水가 왼쪽에 붙으며 氵(삼수변)으로 변신!", lv:"7급", phonetic:"every", story:"물(氵)과 매양 매(每→해)가 합쳐진 바다예요!" },
  { char:"洋", rd:"양", mn:"큰 바다",   type:"형성자", comp:["water","king"],      st:"left-right", vt:{water:"氵"}, ts:"水가 왼쪽에 붙으며 氵(삼수변)으로 변신!", lv:"7급", phonetic:"king", story:"물(氵)과 왕(王→양)이 합쳐진 큰 바다예요!" },
  { char:"池", rd:"지", mn:"못",        type:"형성자", comp:["water","also"],      st:"left-right", vt:{water:"氵"}, ts:"水가 왼쪽에 붙으며 氵(삼수변)으로 변신!", lv:"7급", phonetic:"also", story:"물(氵)과 야(也→지)가 합쳐진 연못이에요!" },
  { char:"活", rd:"활", mn:"살다",      type:"형성자", comp:["water","mouth"],     st:"left-right", vt:{water:"氵"}, ts:"水가 왼쪽에 붙으며 氵(삼수변)으로 변신!", lv:"7급", phonetic:"mouth", story:"물(氵)처럼 생기있게(舌→활) 살아가는 모습이에요!" },
  { char:"地", rd:"지", mn:"땅",        type:"형성자", comp:["earth","also"],      st:"left-right", vt:{}, ts:null, lv:"7급", phonetic:"also", story:"흙(土)과 야(也→지)가 합쳐진 땅이에요!" },
  { char:"村", rd:"촌", mn:"마을",      type:"형성자", comp:["tree","stop"],       st:"left-right", vt:{}, ts:null, lv:"7급", phonetic:"stop", story:"나무(木)와 마디 촌(寸→촌)이 합쳐진 마을이에요!" },
  { char:"茶", rd:"다", mn:"차",        type:"형성자", comp:["grass","tree"],      st:"top-bottom", vt:{grass:"艹"}, ts:"艸가 위에 붙으며 艹(초두머리)로 변신!", lv:"7급", phonetic:"tree", story:"차나무(木)에서 자라는 풀잎(艸)으로 만든 차예요!" },
  { char:"忙", rd:"망", mn:"바쁘다",    type:"형성자", comp:["heart","moon"],      st:"left-right", vt:{heart:"忄"}, ts:"心이 왼쪽에 붙으며 忄(심방변)으로 변신!", lv:"7급", phonetic:"moon", story:"마음(忄)과 없을 망(亡→망)이 합쳐진 바쁨이에요!" },
  { char:"想", rd:"상", mn:"생각",      type:"형성자", comp:["heart","tree"],      st:"top-bottom", vt:{}, ts:null, lv:"7급", phonetic:"tree", story:"마음(心)과 서로 상(相→상)이 합쳐진 생각이에요!" },
  { char:"感", rd:"감", mn:"느끼다",    type:"형성자", comp:["heart","mouth"],     st:"top-bottom", vt:{}, ts:null, lv:"7급", phonetic:"mouth", story:"마음(心)과 다 함(咸→감)이 합쳐진 느낌이에요!" },
  { char:"愛", rd:"애", mn:"사랑",      type:"회의자", comp:["heart","foot"],      st:"compound",   vt:{}, ts:null, lv:"7급", story:"마음(心)을 담아 발(夊)로 천천히 다가가는 사랑이에요!" },
  { char:"息", rd:"식", mn:"숨·쉬다",   type:"회의자", comp:["self","heart"],      st:"top-bottom", vt:{}, ts:null, lv:"7급", story:"코(自)로 숨을 들이쉬면 마음(心)이 편안해져요!" },
  { char:"記", rd:"기", mn:"기록하다",  type:"형성자", comp:["speech","stop"],     st:"left-right", vt:{speech:"訁"}, ts:"言이 왼쪽에 붙으며 訁(말씀언변)으로 변신!", lv:"7급", phonetic:"stop", story:"말(訁)과 자기 기(己→기)가 합쳐진 기록이에요!" },
  { char:"語", rd:"어", mn:"언어",      type:"형성자", comp:["speech","mouth"],    st:"left-right", vt:{speech:"訁"}, ts:"言이 왼쪽에 붙으며 訁(말씀언변)으로 변신!", lv:"7급", phonetic:"mouth", story:"말(訁)과 오(吾→어)가 합쳐진 언어예요!" },
  { char:"話", rd:"화", mn:"이야기",    type:"형성자", comp:["speech","king"],     st:"left-right", vt:{speech:"訁"}, ts:"言이 왼쪽에 붙으며 訁(말씀언변)으로 변신!", lv:"7급", phonetic:"king", story:"말(訁)과 혀(舌→화)가 합쳐진 이야기예요!" },
  { char:"問", rd:"문", mn:"묻다",      type:"회의자", comp:["gate","mouth"],      st:"enclosure",  vt:{}, ts:null, lv:"7급", story:"문(門) 앞에서 입(口)으로 '누구세요?' 하고 묻는 모습이에요!" },
  { char:"聞", rd:"문", mn:"듣다",      type:"회의자", comp:["gate","ear"],        st:"enclosure",  vt:{}, ts:null, lv:"7급", story:"문(門) 틈 사이로 귀(耳)를 대고 소리를 듣는 모습이에요!" },
  { char:"間", rd:"간", mn:"사이",      type:"회의자", comp:["gate","sun"],        st:"enclosure",  vt:{}, ts:null, lv:"7급", story:"문(門) 틈 사이로 해(日)가 빛나는 모습이에요!" },
  { char:"閉", rd:"폐", mn:"닫다",      type:"회의자", comp:["gate","one"],        st:"enclosure",  vt:{}, ts:null, lv:"7급", story:"문(門)에 빗장(一)을 걸어 닫은 모습이에요!" },
  { char:"集", rd:"집", mn:"모이다",    type:"회의자", comp:["bird","tree"],       st:"top-bottom", vt:{bird:"隹"}, ts:"鳥가 나무 위에 앉으며 隹(새추)로 간소화!", lv:"7급", story:"새(隹)들이 나무(木) 위에 모여 앉은 모습이에요!" },
  { char:"鳴", rd:"명", mn:"울다",      type:"회의자", comp:["bird","mouth"],      st:"left-right", vt:{}, ts:null, lv:"7급", story:"새(鳥)가 입(口)으로 소리를 내어 울어요!" },
  { char:"知", rd:"지", mn:"알다",      type:"회의자", comp:["arrow","mouth"],     st:"left-right", vt:{}, ts:null, lv:"7급", story:"화살(矢)처럼 빠르게 입(口)으로 말하는 것이 아는 것이에요!" },
  { char:"別", rd:"별", mn:"나누다",    type:"회의자", comp:["bone","knife"],      st:"left-right", vt:{knife:"刂"}, ts:"刀가 오른쪽에 붙으며 刂(도방)으로 변신!", lv:"7급", story:"뼈(骨)를 칼(刂)로 발라 나누는 모습이에요!" },
  { char:"軍", rd:"군", mn:"군사",      type:"회의자", comp:["cart","roof"],       st:"top-bottom", vt:{}, ts:null, lv:"7급", story:"지붕(冖) 아래 수레(車)들이 늘어선 군대예요!" },
  { char:"夜", rd:"야", mn:"밤",        type:"회의자", comp:["person","evening","moon"],st:"compound",vt:{person:"亻"},ts:null,lv:"7급",story:"사람(亻)이 저녁(夕)에 달(月) 아래를 걷는 밤이에요!" },
  { char:"朝", rd:"조", mn:"아침",      type:"회의자", comp:["sun","moon"],        st:"compound",   vt:{}, ts:null, lv:"7급", story:"달(月)이 지고 해(日)가 막 떠오르는 아침이에요!" },
  { char:"春", rd:"춘", mn:"봄",        type:"형성자", comp:["grass","sun"],       st:"top-bottom", vt:{grass:"艹"}, ts:"艸가 위에 붙으며 艹(초두머리)로 변신!", lv:"7급", phonetic:"sun", story:"풀(艸)과 해(日)가 만나 따뜻한 봄이 왔어요!" },
  { char:"時", rd:"시", mn:"때",        type:"형성자", comp:["sun","stop"],        st:"left-right", vt:{}, ts:null, lv:"7급", phonetic:"stop", story:"해(日)와 절(寺→시)이 합쳐진 때·시간이에요!" },
  { char:"福", rd:"복", mn:"복",        type:"형성자", comp:["show","mouth"],      st:"left-right", vt:{show:"礻"}, ts:"示가 왼쪽에 붙으며 礻(보일시변)으로 변신!", lv:"7급", phonetic:"mouth", story:"신(礻)과 가득 찰 복(畐→복)이 합쳐진 복이에요!" },
  { char:"紅", rd:"홍", mn:"붉다",      type:"형성자", comp:["silk","work"],       st:"left-right", vt:{silk:"糹"}, ts:"糸가 왼쪽에 붙으며 糹(실사변)으로 변신!", lv:"7급", phonetic:"work", story:"실(糹)과 장인 공(工→홍)이 합쳐진 붉은 색이에요!" },
  { char:"放", rd:"방", mn:"놓다",      type:"형성자", comp:["direction","power"], st:"left-right", vt:{direction:"方"}, ts:"方이 왼쪽 변으로 사용!", lv:"7급", phonetic:"direction", story:"힘(力)을 써서 방향(方→방)으로 놓아주는 모습이에요!" },
];

const STRUCT_LABEL = { "left-right":"좌우","top-bottom":"상하","enclosure":"에워싸기","compound":"복합" };

// ── 미션 정의 ─────────────────────────────────────────────
function isMissionDone(mission, mp) {
  if (mission.subs) return mission.subs.every(sub => (mp[sub.id]||0) >= sub.goal);
  return (mp[mission.id]||0) >= mission.goal;
}
function missionTotals(mission, mp) {
  if (mission.subs) {
    const progress = mission.subs.reduce((s,sub)=>s+Math.min(mp[sub.id]||0,sub.goal),0);
    const goal     = mission.subs.reduce((s,sub)=>s+sub.goal,0);
    return { progress, goal };
  }
  return { progress: mp[mission.id]||0, goal: mission.goal };
}
function getTodayMission() {
  const day = new Date().getDay();
  return MISSIONS.find(m => m.type==="daily" && m.day===day) || MISSIONS[0];
}

const MISSIONS = [
  { id:"m_sun", type:"daily", day:0, title:"☀️ 일요일 — 日 + 자유", reward:"☀️ 태양왕 도장",
    subs:[
      { id:"m_sun_a", label:"☀️ 日 한자", goal:3, condition:(c)=>{ const x=CHARACTERS.find(h=>h.char===c); return x&&x.comp.includes("sun"); }, hint:"明, 東, 早, 時, 晴..." },
      { id:"m_sun_b", label:"🎲 자유 조합", goal:2, condition:(c)=>!!CHARACTERS.find(h=>h.char===c), hint:"어떤 한자든 좋아요!" },
    ]},
  { id:"m_mon", type:"daily", day:1, title:"🌙 월요일 — 月 + 人", reward:"🌙 달빛 도장",
    subs:[
      { id:"m_mon_a", label:"🌙 月 한자", goal:2, condition:(c)=>{ const x=CHARACTERS.find(h=>h.char===c); return x&&x.comp.includes("moon"); }, hint:"明, 多, 名, 夜, 忙, 朝..." },
      { id:"m_mon_b", label:"👤 人·亻 한자", goal:2, condition:(c)=>{ const x=CHARACTERS.find(h=>h.char===c); return x&&x.comp.includes("person"); }, hint:"休, 仙, 住, 作, 信..." },
    ]},
  { id:"m_tue", type:"daily", day:2, title:"🔥 화요일 — 火 + 心", reward:"🔥 열정 도장",
    subs:[
      { id:"m_tue_a", label:"🔥 火·灬 한자", goal:2, condition:(c)=>{ const x=CHARACTERS.find(h=>h.char===c); return x&&x.comp.includes("fire"); }, hint:"炎, 炭, 秋..." },
      { id:"m_tue_b", label:"❤️ 心·忄 한자", goal:2, condition:(c)=>{ const x=CHARACTERS.find(h=>h.char===c); return x&&x.comp.includes("heart"); }, hint:"思, 忙, 想, 感, 愛..." },
    ]},
  { id:"m_wed", type:"daily", day:3, title:"💧 수요일 — 水 + 目", reward:"💧 맑은눈 도장",
    subs:[
      { id:"m_wed_a", label:"💧 水·氵 한자", goal:2, condition:(c)=>{ const x=CHARACTERS.find(h=>h.char===c); return x&&x.comp.includes("water"); }, hint:"江, 海, 洋, 池, 活..." },
      { id:"m_wed_b", label:"👁️ 目 한자", goal:2, condition:(c)=>{ const x=CHARACTERS.find(h=>h.char===c); return x&&x.comp.includes("eye"); }, hint:"思, 看, 相..." },
    ]},
  { id:"m_thu", type:"daily", day:4, title:"🌳 목요일 — 木 + 言", reward:"🌳 숲의소리 도장",
    subs:[
      { id:"m_thu_a", label:"🌳 木 한자", goal:2, condition:(c)=>{ const x=CHARACTERS.find(h=>h.char===c); return x&&x.comp.includes("tree"); }, hint:"林, 森, 東, 校, 村..." },
      { id:"m_thu_b", label:"💬 言·訁 한자", goal:2, condition:(c)=>{ const x=CHARACTERS.find(h=>h.char===c); return x&&x.comp.includes("speech"); }, hint:"記, 語, 話, 信..." },
    ]},
  { id:"m_fri", type:"daily", day:5, title:"⚙️ 금요일 — 金 + 宀", reward:"⚙️ 황금열쇠 도장",
    subs:[
      { id:"m_fri_a", label:"⚙️ 金 한자", goal:2, condition:(c)=>{ const x=CHARACTERS.find(h=>h.char===c); return x&&x.comp.includes("gold"); }, hint:"銀, 鐵..." },
      { id:"m_fri_b", label:"🏠 宀 한자", goal:2, condition:(c)=>{ const x=CHARACTERS.find(h=>h.char===c); return x&&x.comp.includes("roof"); }, hint:"安, 字, 家, 室, 空..." },
    ]},
  { id:"m_sat", type:"daily", day:6, title:"🌍 토요일 — 土 + 王", reward:"👑 대지의왕 도장",
    subs:[
      { id:"m_sat_a", label:"🌍 土 한자", goal:2, condition:(c)=>{ const x=CHARACTERS.find(h=>h.char===c); return x&&x.comp.includes("earth"); }, hint:"地, 場, 圭, 垚, 奎..." },
      { id:"m_sat_b", label:"👑 王 한자", goal:2, condition:(c)=>{ const x=CHARACTERS.find(h=>h.char===c); return x&&x.comp.includes("king"); }, hint:"住, 洋, 話..." },
    ]},
  { id:"c1", type:"challenge", title:"🚪 문 마스터",       reward:"🗝️ 마스터 열쇠",
    subs:[{ id:"c1_a", label:"門 계열 한자", goal:3, condition:(c)=>{ const x=CHARACTERS.find(h=>h.char===c); return x&&x.comp.includes("gate"); }, hint:"聞, 間, 問, 閉..." }]},
  { id:"c2", type:"challenge", title:"🌿 식물 박사",       reward:"🌱 식물 박사 메달",
    subs:[{ id:"c2_a", label:"艹 계열 한자", goal:4, condition:(c)=>{ const x=CHARACTERS.find(h=>h.char===c); return x&&x.comp.includes("grass"); }, hint:"花, 草, 茶, 春, 萬..." }]},
  { id:"c3", type:"challenge", title:"👤 사람 탐험가",     reward:"🏅 탐험가 메달",
    subs:[{ id:"c3_a", label:"人·亻 한자", goal:5, condition:(c)=>{ const x=CHARACTERS.find(h=>h.char===c); return x&&x.comp.includes("person"); }, hint:"亻이 붙은 한자를 모두 찾아봐요!" }]},
  { id:"c4", type:"challenge", title:"🌊 물 박사",         reward:"🏊 수영 챔피언",
    subs:[{ id:"c4_a", label:"水·氵 한자", goal:6, condition:(c)=>{ const x=CHARACTERS.find(h=>h.char===c); return x&&x.comp.includes("water"); }, hint:"氵이 붙은 한자를 모두 찾아봐요!" }]},
  { id:"c5", type:"challenge", title:"⭐ 8급 완전정복",   reward:"🏆 8급 왕관",
    subs:[{ id:"c5_a", label:"8급 한자", goal:20, condition:(c)=>{ const x=CHARACTERS.find(h=>h.char===c); return x&&x.lv==="8급"; }, hint:"8급 한자는 가장 기본이 되는 한자들이에요!" }]},
];

// ── 폴백 메시지 ───────────────────────────────────────────
const FALLBACK = {
  "person+sun":"사람이 해를 품은 모습! 해처럼 빛나는 사람이에요!",
  "fire+water":"불과 물이 만났어요! 어떻게 될까요?",
  "mountain+water":"산과 물이 만나면 아름다운 계곡이 돼요!",
  "slash+ten":"삐침(丿)과 열(十)이 만나면 千이나 午나 牛가 돼요!",
  "slash+earth":"흙 위로 새싹이 솟아나면 生(나다)이 될 것 같아요!",
  "slash+slash":"삐침 두 개가 벌어지면 여덟(八)이에요!",
  "earth+earth":"흙이 두 개 쌓이면 상서로운 圭(홀)가 돼요!",
  "ten+mouth":"열(十)과 입(口)이 만나면 밭(田)이 돼요!",
  "rice+fire":"벼(禾)를 불(火)에 말리면 가을(秋)이 와요!",
  "rice+mouth":"벼(禾)와 입(口)이 만나면 화목하다(和)예요!",
};
function getFallback(ids) {
  const k=ids.join("+"), rk=[...ids].reverse().join("+");
  return FALLBACK[k]||FALLBACK[rk]||
    ids.map(id=>RMAP[id]?RMAP[id].meaning:id).join("과 ")+"이(가) 만났어요. 어떤 뜻이 생길까요? 네가 이름 붙여봐!";
}

function matchChar(slots) {
  const ids = slots.filter(Boolean).map(s=>s.id);
  if (ids.length<2) return null;
  return CHARACTERS.find(c=>{
    if (c.comp.length!==ids.length) return false;
    return c.comp.every((x,i)=>x===ids[i]) || [...c.comp].reverse().every((x,i)=>x===ids[i]);
  });
}

// ── 서브 컴포넌트 ─────────────────────────────────────────
function TypeBadge({ type }) {
  const tc = TYPE_COLOR[type]||{ bg:"#eee", tx:"#666", bd:"#ccc" };
  return (
    <View style={{ backgroundColor:tc.bg, borderWidth:0.5, borderColor:tc.bd,
      borderRadius:8, paddingHorizontal:6, paddingVertical:1, marginLeft:4 }}>
      <Text style={{ fontSize:10, color:tc.tx, fontWeight:"500" }}>{type}</Text>
    </View>
  );
}

function AIDeepPanel({ ch }) {
  const [text, setText] = useState(null);
  const [loading, setLoading] = useState(false);
  const [asked, setAsked] = useState(false);
  const ask = async () => {
    if (asked) return;
    setAsked(true); setLoading(true);
    const res = await getAIDeepExplain(ch.char, ch.mn, ch.story);
    setText(res||"선생님이 잠깐 자리를 비웠어요. 나중에 다시 물어봐요! 😊");
    setLoading(false);
  };
  return (
    <View style={p.panel}>
      {!asked ? (
        <TouchableOpacity onPress={ask} style={p.btn}>
          <Text style={p.btnTxt}>🤖 선생님께 더 물어보기</Text>
        </TouchableOpacity>
      ) : loading ? (
        <View style={{ flexDirection:"row", alignItems:"center", gap:8, padding:10 }}>
          <ActivityIndicator size="small" color="#7CA8E8"/>
          <Text style={{ fontSize:12, color:"#7CA8E8" }}>선생님이 생각 중이에요...</Text>
        </View>
      ) : (
        <View style={{ padding:12 }}>
          <Text style={{ fontSize:11, color:"#185FA5", fontWeight:"500", marginBottom:6 }}>🤖 선생님의 추가 설명</Text>
          <Text style={{ fontSize:13, color:"#0C447C", lineHeight:20 }}>{text}</Text>
        </View>
      )}
    </View>
  );
}
const p = StyleSheet.create({
  panel:  { marginTop:10, borderRadius:12, borderWidth:1, borderColor:"#B5D4F4", backgroundColor:"#E6F1FB", overflow:"hidden" },
  btn:    { padding:12, alignItems:"center" },
  btnTxt: { fontSize:13, color:"#185FA5", fontWeight:"500" },
});

function MissionBar({ mission, missionProgress }) {
  const done = isMissionDone(mission, missionProgress);
  const { progress:total, goal:totalGoal } = missionTotals(mission, missionProgress);
  const pct = Math.min(total/totalGoal, 1);
  const anim = useRef(new Animated.Value(0)).current;
  useEffect(()=>{
    Animated.timing(anim,{ toValue:pct, duration:500, useNativeDriver:false }).start();
  },[pct]);
  return (
    <View style={[mb.bar, done&&{ borderColor:"#5DCAA5", backgroundColor:"#E6F5EE" }]}>
      <View style={{ flexDirection:"row", justifyContent:"space-between", alignItems:"center", marginBottom:4 }}>
        <Text style={{ fontSize:14, fontWeight:"500", color:done?"#0F6E56":"#333" }}>{mission.title}</Text>
        <Text style={{ fontSize:12, color:done?"#0F6E56":"#888" }}>{total}/{totalGoal}</Text>
      </View>
      <View style={mb.track}>
        <Animated.View style={[mb.fill,{
          width:anim.interpolate({ inputRange:[0,1], outputRange:["0%","100%"] }),
          backgroundColor:done?"#5DCAA5":"#7CA8E8",
        }]}/>
      </View>
      {mission.subs && (
        <View style={{ marginTop:10, gap:6 }}>
          {mission.subs.map(sub=>{
            const sp = Math.min(missionProgress[sub.id]||0, sub.goal);
            const sDone = sp>=sub.goal;
            return (
              <View key={sub.id}>
                <View style={{ flexDirection:"row", justifyContent:"space-between", marginBottom:3 }}>
                  <Text style={{ fontSize:11, color:sDone?"#0F6E56":"#666" }}>{sub.label}</Text>
                  <Text style={{ fontSize:11, color:sDone?"#0F6E56":"#888" }}>{sp}/{sub.goal}</Text>
                </View>
                <View style={[mb.track,{ height:5 }]}>
                  <View style={[mb.fill,{ height:5, width:`${(sp/sub.goal)*100}%`, backgroundColor:sDone?"#5DCAA5":"#AFA9EC" }]}/>
                </View>
                {!sDone&&<Text style={{ fontSize:10, color:"#aaa", marginTop:2 }}>💡 {sub.hint}</Text>}
              </View>
            );
          })}
        </View>
      )}
      {done&&<Text style={{ fontSize:13, color:"#0F6E56", fontWeight:"500", marginTop:6 }}>🎉 {mission.reward} 획득!</Text>}
    </View>
  );
}
const mb = StyleSheet.create({
  bar:   { borderWidth:1, borderColor:"#ddd", borderRadius:14, padding:14, marginBottom:10, backgroundColor:"#fff" },
  track: { height:8, backgroundColor:"#eee", borderRadius:4, overflow:"hidden", marginBottom:6 },
  fill:  { height:8, borderRadius:4 },
});

// ── 메인 앱 ──────────────────────────────────────────────
const TABS = [
  { k:"game", label:"🎮 조립" },
  { k:"mission", label:"🎯 미션" },
  { k:"dict", label:"📖 사전" },
  { k:"collection", label:"🗂️ 모음" },
];

export default function App() {
  const [slots, setSlots]         = useState([null, null]);
  const [result, setResult]       = useState(null);
  const [phase, setPhase]         = useState("idle");
  const [discovered, setDisc]     = useState([]);
  const [catFilter, setCat]       = useState("all");
  const [typeFilter, setTF]       = useState("all");
  const [lvFilter, setLV]         = useState("all");
  const [activeTab, setTab]       = useState("game");
  const [missionMode, setMMode]   = useState("daily");
  const [missionProgress, setMP]  = useState({});
  const [loaded, setLoaded]       = useState(false);
  const timer = useRef(null);

  useEffect(()=>{
    (async()=>{
      const savedDisc = await loadData(SK.DISCOVERED, []);
      const savedMP   = await loadData(SK.MISSION_PROG, {});
      setDisc(savedDisc);
      setMP(savedMP);
      setLoaded(true);
    })();
  },[]);

  const addToSlot = (r) => {
    if (phase!=="idle") return;
    setSlots(prev=>{
      const i=prev.findIndex(s=>s===null);
      if (i===-1) return prev;
      const n=[...prev]; n[i]=r; return n;
    });
    setResult(null);
  };
  const removeSlot = (i) => {
    if (phase!=="idle") return;
    setSlots(prev=>{ const n=[...prev]; n[i]=null; return n; });
    setResult(null);
  };
  const clearAll = () => {
    if (timer.current) clearTimeout(timer.current);
    setSlots([null,null]); setResult(null); setPhase("idle");
  };

  const assemble = async () => {
    if (slots.filter(Boolean).length<2||phase!=="idle") return;
    setPhase("merging");
    timer.current = setTimeout(async()=>{
      const match = matchChar(slots);
      if (match) {
        setResult({ type:"success", ch:match });
        let next = discovered;
        if (!discovered.includes(match.char)) {
          next = [...discovered, match.char];
          setDisc(next);
          saveData(SK.DISCOVERED, next);
        }
        let newMP = { ...missionProgress };
        let changed = false;
        MISSIONS.forEach(mis=>{
          (mis.subs||[]).forEach(sub=>{
            if (sub.condition(match.char)) {
              const already = (newMP[sub.id+"_chars"]||[]).includes(match.char);
              if (!already) {
                newMP = { ...newMP,
                  [sub.id]: (newMP[sub.id]||0)+1,
                  [sub.id+"_chars"]: [...(newMP[sub.id+"_chars"]||[]), match.char],
                };
                changed = true;
              }
            }
          });
        });
        if (changed) { setMP(newMP); saveData(SK.MISSION_PROG, newMP); }
        setPhase("show");
      } else {
        const ids = slots.filter(Boolean).map(s=>s.id);
        const meanings = slots.filter(Boolean).map(s=>s.meaning);
        setPhase("show");
        setResult({ type:"creative", story:"...", aiPending:true });
        const aiStory = await getAICreative(meanings);
        setResult({ type:"creative", story:aiStory||getFallback(ids), aiPending:false });
      }
    }, 500);
  };

  const canAssemble = slots.filter(Boolean).length>=2&&phase==="idle";
  const cats = ["all",...Object.keys(CAT_LABEL)];
  const filteredR = RADICALS.filter(r=>catFilter==="all"||r.cat===catFilter);
  const filteredC = CHARACTERS.filter(c=>
    (typeFilter==="all"||c.type===typeFilter)&&
    (lvFilter==="all"||c.lv===lvFilter)
  );
  const variantR = RADICALS.filter(r=>r.variants.length>0);
  const todayMission = getTodayMission();
  const totalDone = MISSIONS.filter(m=>isMissionDone(m,missionProgress)).length;
  const grade8 = CHARACTERS.filter(c=>c.lv==="8급").length;
  const grade7 = CHARACTERS.filter(c=>c.lv==="7급").length;

  if (!loaded) {
    return (
      <SafeAreaView style={[s.safe,{ justifyContent:"center", alignItems:"center" }]}>
        <Text style={{ fontSize:36, marginBottom:16 }}>臻粼漢字</Text>
        <ActivityIndicator size="large" color="#5DCAA5"/>
        <Text style={{ fontSize:13, color:"#888", marginTop:12 }}>저장된 데이터를 불러오는 중...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={s.safe}>
      {/* 헤더 */}
      <View style={s.header}>
        <Text style={s.headerTitle}>臻粼漢字 v6.0</Text>
        <Text style={s.headerSub}>블록 {RADICALS.length}개 · 8급 {grade8} · 7급 {grade7} · 발견 {discovered.length} · 미션 {totalDone}/{MISSIONS.length}</Text>
      </View>

      {/* 탭 바 */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.tabBar}
        contentContainerStyle={{ paddingHorizontal:12, gap:6, alignItems:"center" }}>
        {TABS.map(t=>(
          <TouchableOpacity key={t.k} onPress={()=>{ setTab(t.k); clearAll(); }}
            style={[s.tabBtn, activeTab===t.k&&s.tabBtnActive]}>
            <Text style={[s.tabTxt, activeTab===t.k&&s.tabTxtActive]}>{t.label}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <ScrollView style={{ flex:1 }} contentContainerStyle={{ padding:14, paddingBottom:40 }}>

        {/* ── 조립 탭 ── */}
        {activeTab==="game"&&(
          <>
            {/* 오늘의 미션 배너 */}
            {(()=>{
              const done = isMissionDone(todayMission, missionProgress);
              return (
                <TouchableOpacity onPress={()=>setTab("mission")}
                  style={[s.missionBanner, done&&{ backgroundColor:"#E6F5EE", borderColor:"#5DCAA5" }]}>
                  <View style={{ flex:1 }}>
                    <Text style={{ fontSize:11, color:"#185FA5", fontWeight:"500" }}>🎯 오늘의 미션 — {todayMission.title}</Text>
                    {(todayMission.subs||[]).map(sub=>{
                      const sp = Math.min(missionProgress[sub.id]||0, sub.goal);
                      return (
                        <Text key={sub.id} style={{ fontSize:11, color:sp>=sub.goal?"#0F6E56":"#555", marginTop:3 }}>
                          {sp>=sub.goal?"✓ ":"· "}{sub.label}  {sp}/{sub.goal}
                        </Text>
                      );
                    })}
                  </View>
                  <View style={{ alignItems:"flex-end", justifyContent:"center", paddingLeft:8 }}>
                    {done ? <Text style={{ fontSize:20 }}>🎉</Text>
                          : <Text style={{ fontSize:11, color:"#185FA5" }}>탭해서{"\n"}자세히 보기</Text>}
                  </View>
                </TouchableOpacity>
              );
            })()}

            {/* 슬롯 */}
            <View style={s.slotBox}>
              <Text style={s.hint}>블록을 탭해서 조합해보세요</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ justifyContent:"center", alignItems:"center", gap:10, minHeight:90, paddingHorizontal:8 }}>
                {slots.map((slot,i)=>{
                  const c = slot?CC[slot.cat]:null;
                  const vs = result?.type==="success"?result.ch.vt[slot?.id]:null;
                  return (
                    <View key={i} style={{ flexDirection:"row", alignItems:"center", gap:8 }}>
                      {i>0&&<Text style={s.plus}>+</Text>}
                      <TouchableOpacity onPress={()=>removeSlot(i)}
                        style={[s.slot, slot?{ backgroundColor:c.bg, borderColor:c.bd, borderWidth:2 }:s.slotEmpty]}>
                        {slot?(
                          <>
                            <Text style={[s.slotChar,{ color:c.tx }]}>{vs||slot.symbol}</Text>
                            <Text style={[s.slotMeaning,{ color:c.tx }]}>{slot.meaning}</Text>
                            {vs&&<Text style={[s.slotSub,{ color:c.tx }]}>변형!</Text>}
                          </>
                        ):(
                          <Text style={s.slotEmptyTxt}>블록{"\n"}추가</Text>
                        )}
                      </TouchableOpacity>
                    </View>
                  );
                })}
                {slots.length<3&&phase==="idle"&&(
                  <TouchableOpacity onPress={()=>setSlots(p=>[...p,null])} style={s.addSlotBtn}>
                    <Text style={s.addSlotTxt}>+</Text>
                  </TouchableOpacity>
                )}
              </ScrollView>
              <View style={s.btnRow}>
                <TouchableOpacity onPress={assemble} disabled={!canAssemble}
                  style={[s.assembleBtn,!canAssemble&&s.assembleBtnDis]}>
                  <Text style={[s.assembleTxt,!canAssemble&&s.assembleTxtDis]}>
                    {phase==="merging"?"조합 중...":"조합해보기! ✨"}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={clearAll} style={s.clearBtn}>
                  <Text style={s.clearTxt}>다시</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* 결과 패널 */}
            {result&&phase==="show"&&(
              <View style={[s.resultBox,{
                borderColor:result.type==="success"?"#5DCAA5":"#EF9F27",
                backgroundColor:result.type==="success"?"#E6F5EE":"#FAEEDA",
              }]}>
                {result.type==="success"?(
                  <>
                    {result.ch.ts&&(
                      <View style={s.transformBox}>
                        <Text style={s.transformLabel}>부수 변형 과정</Text>
                        <View style={{ flexDirection:"row", alignItems:"center", flexWrap:"wrap", gap:6, marginTop:6 }}>
                          {result.ch.comp.map((cid,i)=>{
                            const rad=RMAP[cid]; if(!rad) return null;
                            const c=CC[rad.cat]; const vs=result.ch.vt[cid];
                            return (
                              <View key={i} style={{ flexDirection:"row", alignItems:"center", gap:6 }}>
                                {i>0&&<Text style={{ color:"#0F6E56", fontSize:16 }}>+</Text>}
                                <View style={{ alignItems:"center" }}>
                                  <Text style={{ fontSize:24, color:c.tx, fontWeight:vs?"700":"400" }}>{vs||rad.symbol}</Text>
                                  <Text style={{ fontSize:9, color:"#666" }}>{rad.meaning}</Text>
                                </View>
                              </View>
                            );
                          })}
                          <Text style={{ fontSize:16, color:"#0F6E56", marginLeft:4 }}>=</Text>
                          <Text style={{ fontSize:36, color:"#0F6E56", fontWeight:"500", marginLeft:4 }}>{result.ch.char}</Text>
                        </View>
                        <Text style={{ fontSize:11, color:"#0F6E56", marginTop:6 }}>{result.ch.ts}</Text>
                      </View>
                    )}
                    {result.ch.type==="형성자"&&result.ch.phonetic&&RMAP[result.ch.phonetic]&&(
                      <View style={s.phoneticBox}>
                        <Text style={{ fontSize:12, color:"#3344AA" }}>
                          형성자 구조: 뜻(형부) + 소리(성부) {RMAP[result.ch.phonetic].symbol}({RMAP[result.ch.phonetic].meaning})
                        </Text>
                      </View>
                    )}
                    <View style={{ flexDirection:"row", alignItems:"center", gap:14, marginTop:12, marginBottom:8 }}>
                      <Text style={{ fontSize:56, color:"#0F6E56" }}>{result.ch.char}</Text>
                      <View style={{ flex:1 }}>
                        <View style={{ flexDirection:"row", alignItems:"center", flexWrap:"wrap" }}>
                          <Text style={{ fontSize:17, fontWeight:"500", color:"#0F6E56" }}>{result.ch.rd} · {result.ch.mn}</Text>
                          <TypeBadge type={result.ch.type}/>
                        </View>
                        <Text style={{ fontSize:12, color:"#1D9E75", marginTop:3 }}>
                          {result.ch.lv} · {STRUCT_LABEL[result.ch.st]} · 완성! 🎉
                        </Text>
                      </View>
                    </View>
                    <View style={s.storyBox}>
                      <Text style={{ fontSize:14, color:"#0F6E56", lineHeight:22 }}>{result.ch.story}</Text>
                    </View>
                    <AIDeepPanel ch={result.ch} key={result.ch.char}/>
                  </>
                ):(
                  <>
                    <Text style={{ fontSize:14, fontWeight:"500", color:"#BA7517", marginBottom:8 }}>한자는 아니지만... 이런 뜻은 어때요? 🌈</Text>
                    <View style={s.storyBox}>
                      {result.aiPending?(
                        <View style={{ flexDirection:"row", alignItems:"center", gap:8, padding:4 }}>
                          <ActivityIndicator size="small" color="#BA7517"/>
                          <Text style={{ fontSize:13, color:"#BA7517" }}>선생님이 상상력을 발휘 중이에요...</Text>
                        </View>
                      ):(
                        <Text style={{ fontSize:14, color:"#854F0B", lineHeight:22 }}>{result.story}</Text>
                      )}
                    </View>
                    {!result.aiPending&&(
                      <Text style={{ fontSize:12, color:"#BA7517", marginTop:8 }}>틀린 게 아니에요. 새로운 글자를 상상한 거예요!</Text>
                    )}
                  </>
                )}
              </View>
            )}

            {/* 팔레트 */}
            <Text style={s.paletteTitle}>의미 블록 팔레트 ({RADICALS.length}개)</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom:10 }}
              contentContainerStyle={{ gap:5, paddingVertical:4 }}>
              {cats.map(k=>(
                <TouchableOpacity key={k} onPress={()=>setCat(k)}
                  style={[s.catBtn, catFilter===k&&s.catBtnActive]}>
                  <Text style={[s.catTxt, catFilter===k&&s.catTxtActive]}>
                    {k==="all"?"전체":CAT_LABEL[k]||k}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            <View style={s.palette}>
              {filteredR.map(r=>{
                const c=CC[r.cat];
                const full=!slots.some(s=>s===null);
                const dis=phase!=="idle"||full;
                return (
                  <TouchableOpacity key={r.id} onPress={()=>addToSlot(r)} disabled={dis}
                    style={[s.blockBtn,{ backgroundColor:dis?"#f0f0f0":c.bg, borderColor:dis?"#ccc":c.bd, opacity:dis?0.4:1 }]}>
                    <Text style={[s.blockChar,{ color:dis?"#999":c.tx }]}>{r.symbol}</Text>
                    <Text style={[s.blockMeaning,{ color:dis?"#999":c.tx }]}>{r.meaning}</Text>
                    {r.variants.length>0&&!dis&&(
                      <View style={[s.varBadge,{ backgroundColor:c.bd }]}>
                        <Text style={{ fontSize:7, color:"#fff" }}>변형</Text>
                      </View>
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>
          </>
        )}

        {/* ── 미션 탭 ── */}
        {activeTab==="mission"&&(
          <>
            <View style={s.missionSummary}>
              <Text style={{ fontSize:16, fontWeight:"500", color:"#333" }}>🏆 미션 현황</Text>
              <Text style={{ fontSize:13, color:"#888", marginTop:4 }}>완료 {totalDone} / 전체 {MISSIONS.length}</Text>
              <View style={{ height:6, backgroundColor:"#eee", borderRadius:3, marginTop:10, overflow:"hidden" }}>
                <View style={{ height:6, borderRadius:3, backgroundColor:"#5DCAA5", width:`${(totalDone/MISSIONS.length)*100}%` }}/>
              </View>
            </View>
            <View style={{ flexDirection:"row", gap:8, marginBottom:14 }}>
              {["daily","challenge"].map(k=>(
                <TouchableOpacity key={k} onPress={()=>setMMode(k)}
                  style={[s.catBtn,{ flex:1, alignItems:"center" }, missionMode===k&&s.catBtnActive]}>
                  <Text style={[s.catTxt, missionMode===k&&s.catTxtActive]}>
                    {k==="daily"?"📅 일별 미션":"⚡ 도전 미션"}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            {missionMode==="daily"&&(
              <View style={s.todayBox}>
                <Text style={{ fontSize:11, color:"#185FA5", fontWeight:"500", marginBottom:4 }}>
                  ⭐ 오늘({["일","월","화","수","목","금","토"][new Date().getDay()]}요일) 미션
                </Text>
                <MissionBar mission={todayMission} missionProgress={missionProgress}/>
              </View>
            )}
            {MISSIONS.filter(m=>m.type===(missionMode==="daily"?"daily":"challenge")).map(mis=>(
              <MissionBar key={mis.id} mission={mis} missionProgress={missionProgress}/>
            ))}
            <View style={s.missionTip}>
              <Text style={{ fontSize:12, color:"#888", lineHeight:18 }}>
                💡 조립 탭에서 한자를 만들면 미션이 자동으로 진행돼요!{"\n"}
                같은 한자를 여러 번 만들어도 1번만 카운트됩니다.
              </Text>
            </View>
          </>
        )}

        {/* ── 사전 탭 ── */}
        {activeTab==="dict"&&(
          <>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom:8 }}
              contentContainerStyle={{ gap:6, paddingVertical:4 }}>
              {["all","8급","7급","6급"].map(k=>(
                <TouchableOpacity key={k} onPress={()=>setLV(k)}
                  style={[s.catBtn, lvFilter===k&&s.catBtnActive]}>
                  <Text style={[s.catTxt, lvFilter===k&&s.catTxtActive]}>{k==="all"?"전체 급수":k}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom:12 }}
              contentContainerStyle={{ gap:6, paddingVertical:4 }}>
              {["all","상형자","지사자","회의자","형성자"].map(k=>(
                <TouchableOpacity key={k} onPress={()=>setTF(k)}
                  style={[s.catBtn, typeFilter===k&&s.catBtnActive]}>
                  <Text style={[s.catTxt, typeFilter===k&&s.catTxtActive]}>{k==="all"?"전체 유형":k}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            <Text style={{ fontSize:11, color:"#888", marginBottom:8 }}>{filteredC.length}자 표시 중</Text>
            <View style={{ flexDirection:"row", flexWrap:"wrap", gap:8 }}>
              {filteredC.map(c=>{
                const tc=TYPE_COLOR[c.type]||{ bg:"#eee", tx:"#666", bd:"#ccc" };
                const done=discovered.includes(c.char);
                return (
                  <View key={c.char+c.lv} style={[s.dictCard,{ borderColor:tc.bd, backgroundColor:done?tc.bg:"#fff" }]}>
                    {done&&<Text style={[s.dictDone,{ color:tc.tx }]}>✓</Text>}
                    <Text style={{ fontSize:32, color:tc.tx }}>{c.char}</Text>
                    <View style={{ flexDirection:"row", alignItems:"center", marginTop:4, flexWrap:"wrap" }}>
                      <Text style={{ fontSize:12, fontWeight:"500", color:tc.tx }}>{c.rd} · {c.mn}</Text>
                      <TypeBadge type={c.type}/>
                    </View>
                    <View style={{ flexDirection:"row", flexWrap:"wrap", gap:4, marginTop:4 }}>
                      {c.comp.map((id,i)=>{
                        const r=RMAP[id]; if(!r) return null;
                        const rc=CC[r.cat]; const vs=c.vt[id]; const isP=c.phonetic===id;
                        return (
                          <View key={i} style={{ backgroundColor:isP?"#EEF0FF":rc.bg, borderWidth:0.5,
                            borderColor:isP?"#99AAEE":rc.bd, borderRadius:8, paddingHorizontal:6, paddingVertical:2 }}>
                            <Text style={{ fontSize:11, color:isP?"#3344AA":rc.tx }}>{vs||r.symbol}{isP?"(음)":""}</Text>
                          </View>
                        );
                      })}
                    </View>
                    <Text style={{ fontSize:10, color:"#aaa", marginTop:3 }}>{c.lv}</Text>
                    <Text style={{ fontSize:11, color:"#555", marginTop:3, lineHeight:16 }}>{c.story}</Text>
                  </View>
                );
              })}
            </View>
          </>
        )}

        {/* ── 모음 탭 ── */}
        {activeTab==="collection"&&(
          <>
            <Text style={{ fontSize:12, color:"#888", marginBottom:12 }}>발견 {discovered.length}자 / 전체 {CHARACTERS.length}자</Text>
            {discovered.length===0?(
              <Text style={{ textAlign:"center", color:"#888", fontSize:14, marginTop:40 }}>조립 탭에서 한자를 만들어보세요!</Text>
            ):(
              <>
                <View style={{ flexDirection:"row", flexWrap:"wrap", gap:8 }}>
                  {discovered.map(ch=>{
                    const c=CHARACTERS.find(x=>x.char===ch);
                    const tc=c?(TYPE_COLOR[c.type]||{ bg:"#eee", tx:"#666", bd:"#ccc" }):{ bg:"#eee", tx:"#666", bd:"#ccc" };
                    return (
                      <View key={ch} style={[s.collCard,{ borderColor:tc.bd, backgroundColor:tc.bg }]}>
                        <Text style={{ fontSize:32, color:tc.tx }}>{ch}</Text>
                        <Text style={{ fontSize:12, fontWeight:"500", marginTop:4, color:tc.tx }}>{c?c.rd:""} · {c?c.mn:""}</Text>
                        {c&&<TypeBadge type={c.type}/>}
                      </View>
                    );
                  })}
                </View>
                <TouchableOpacity onPress={async()=>{ await AsyncStorage.multiRemove([SK.DISCOVERED,SK.MISSION_PROG]); setDisc([]); setMP({}); clearAll(); }}
                  style={{ marginTop:24, padding:12, borderRadius:12, borderWidth:1,
                    borderColor:"#F09595", alignItems:"center", backgroundColor:"#FFF0F0" }}>
                  <Text style={{ fontSize:13, color:"#A32D2D" }}>🗑️ 모든 데이터 초기화</Text>
                  <Text style={{ fontSize:11, color:"#A32D2D", marginTop:3, opacity:0.7 }}>발견 한자 · 미션 진행도 모두 삭제</Text>
                </TouchableOpacity>
              </>
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

// ── 스타일 ────────────────────────────────────────────────
const s = StyleSheet.create({
  safe:           { flex:1, backgroundColor:"#fafaf8" },
  header:         { alignItems:"center", paddingVertical:12, borderBottomWidth:0.5, borderColor:"#ddd" },
  headerTitle:    { fontSize:20, fontWeight:"500" },
  headerSub:      { fontSize:11, color:"#888", marginTop:3 },
  tabBar:         { flexGrow:0, paddingVertical:8, borderBottomWidth:0.5, borderColor:"#eee" },
  tabBtn:         { paddingHorizontal:14, paddingVertical:6, borderRadius:20, borderWidth:0.5, borderColor:"#ccc" },
  tabBtnActive:   { backgroundColor:"#222", borderColor:"#222" },
  tabTxt:         { fontSize:12, color:"#666" },
  tabTxtActive:   { color:"#fff", fontWeight:"500" },
  missionBanner:  { flexDirection:"row", alignItems:"center", backgroundColor:"#E6F1FB",
                    borderWidth:1, borderColor:"#B5D4F4", borderRadius:12, padding:12, marginBottom:12 },
  missionSummary: { backgroundColor:"#fff", borderRadius:14, padding:16, marginBottom:14, borderWidth:0.5, borderColor:"#ddd" },
  todayBox:       { backgroundColor:"#FFFBEA", borderRadius:12, padding:12, marginBottom:8, borderWidth:1, borderColor:"#F9CB42" },
  missionTip:     { backgroundColor:"#f8f8f6", borderRadius:12, padding:14, marginTop:6, borderWidth:0.5, borderColor:"#ddd" },
  slotBox:        { backgroundColor:"#f4f4f0", borderRadius:16, padding:16, marginBottom:12, borderWidth:0.5, borderColor:"#ddd" },
  hint:           { fontSize:12, color:"#888", textAlign:"center", marginBottom:12 },
  slot:           { width:76, height:76, borderRadius:14, alignItems:"center", justifyContent:"center" },
  slotEmpty:      { borderWidth:2, borderColor:"#ccc", borderStyle:"dashed", backgroundColor:"#fff" },
  slotEmptyTxt:   { fontSize:11, color:"#aaa", textAlign:"center", lineHeight:16 },
  slotChar:       { fontSize:26, lineHeight:30 },
  slotMeaning:    { fontSize:10, marginTop:2 },
  slotSub:        { fontSize:8, opacity:0.8 },
  plus:           { fontSize:18, color:"#aaa" },
  addSlotBtn:     { width:40, height:40, borderRadius:10, borderWidth:1.5, borderColor:"#ccc", borderStyle:"dashed", alignItems:"center", justifyContent:"center" },
  addSlotTxt:     { fontSize:20, color:"#aaa" },
  btnRow:         { flexDirection:"row", justifyContent:"center", gap:10, marginTop:14 },
  assembleBtn:    { paddingHorizontal:28, paddingVertical:10, borderRadius:22, backgroundColor:"#222" },
  assembleBtnDis: { backgroundColor:"#e8e8e8" },
  assembleTxt:    { fontSize:14, fontWeight:"500", color:"#fff" },
  assembleTxtDis: { color:"#aaa" },
  clearBtn:       { paddingHorizontal:16, paddingVertical:10, borderRadius:22, borderWidth:0.5, borderColor:"#ccc" },
  clearTxt:       { fontSize:13, color:"#666" },
  resultBox:      { borderRadius:16, padding:16, marginBottom:12, borderWidth:2 },
  transformBox:   { backgroundColor:"rgba(255,255,255,0.7)", borderRadius:10, padding:12, marginBottom:8, borderWidth:1, borderColor:"#5DCAA5" },
  transformLabel: { fontSize:11, color:"#0F6E56", fontWeight:"500" },
  phoneticBox:    { backgroundColor:"rgba(100,120,255,0.07)", borderRadius:8, padding:10, marginVertical:6, borderWidth:0.5, borderColor:"#99AAEE" },
  storyBox:       { backgroundColor:"rgba(255,255,255,0.6)", borderRadius:10, padding:12 },
  paletteTitle:   { fontSize:12, color:"#888", marginBottom:8, marginTop:4 },
  palette:        { flexDirection:"row", flexWrap:"wrap", gap:6 },
  blockBtn:       { paddingHorizontal:10, paddingVertical:6, borderRadius:10, borderWidth:0.5, flexDirection:"row", alignItems:"center", gap:4 },
  blockChar:      { fontSize:17, fontWeight:"500" },
  blockMeaning:   { fontSize:10 },
  varBadge:       { borderRadius:5, paddingHorizontal:3, paddingVertical:1 },
  catBtn:         { paddingHorizontal:12, paddingVertical:4, borderRadius:14, borderWidth:0.5, borderColor:"#ccc" },
  catBtnActive:   { backgroundColor:"#222", borderColor:"#222" },
  catTxt:         { fontSize:11, color:"#666" },
  catTxtActive:   { color:"#fff" },
  dictCard:       { width:"47%", borderWidth:0.5, borderRadius:12, padding:12, position:"relative" },
  dictDone:       { position:"absolute", top:8, right:8, fontSize:10, fontWeight:"500" },
  collCard:       { width:"30%", borderWidth:0.5, borderRadius:12, padding:10, alignItems:"center" },
});