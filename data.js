/* =========================================================
   data.js — 학습 콘텐츠 (영어 / 일본어)
   모든 캐릭터·이름·문장은 오리지널입니다.
   ========================================================= */
(function () {
  'use strict';

  /* ---------- 영어 ---------- */
  var EN = {
    id: 'en',
    name: '영어',
    sub: '미국 영어',
    emoji: '🇺🇸',
    flag: '🇺🇸',
    region: '미국',
    accent: 'blue',
    units: [
      {
        id: 'en-u1',
        title: '기초 인사',
        icon: '👋',
        accent: 'blue',
        desc: '안녕! 반가워',
        lessons: [
          {
            id: 'en-u1-l1',
            title: '첫 만남',
            icon: '🌱',
            qs: [
              {
                type: 'choice',
                q: '“Hello!” 의 뜻은?',
                hint: '가장 기본 인사',
                options: ['안녕하세요!', '잘 먹겠습니다', '미안해요', '안녕히 주무세요'],
                a: 0,
                why: 'Hello 는 하루 중 언제든 쓰는 인사예요.'
              },
              {
                type: 'choice',
                q: '“Nice to meet you” 는 언제 쓸까요?',
                options: ['처음 만났을 때', '헤어질 때', '밥 먹을 때', '화났을 때'],
                a: 0,
                why: '처음 만난 사람에게 “만나서 반가워요” 라고 해요.'
              },
              {
                type: 'build',
                q: '“만나서 반가워요” 를 영어로 만들어 보세요',
                answer: ['Nice', 'to', 'meet', 'you'],
                extra: ['see'],
                why: 'Nice to meet you. — 처음 만남의 정석 표현!'
              },
              {
                type: 'match',
                q: '짝을 맞춰 보세요',
                pairs: [
                  ['Hello', '안녕'],
                  ['Good morning', '좋은 아침'],
                  ['Good night', '잘 자'],
                  ['Goodbye', '잘 가']
                ],
                why: '아침·밤·헤어질 때 인사가 모두 달라요.'
              },
              {
                type: 'choice',
                q: '“Good morning” 의 뜻은?',
                options: ['좋은 아침!', '좋은 밤', '안녕히 계세요', '또 봐요'],
                a: 0,
                why: '아침 인사는 Good morning 이에요.'
              }
            ]
          },
          {
            id: 'en-u1-l2',
            title: '이름과 자기소개',
            icon: '🪪',
            qs: [
              {
                type: 'choice',
                q: '“My name is Jina” 의 뜻은?',
                options: ['내 이름은 진아예요', '나는 진아를 좋아해요', '진아는 어디에 있나요', '진아는 학생이에요'],
                a: 0,
                why: 'My name is ~ = 내 이름은 ~예요.'
              },
              {
                type: 'choice',
                q: '“I’m from Korea” 의 뜻은?',
                options: ['저는 한국에서 왔어요', '저는 한국에 가요', '저는 한국 음식이 좋아요', '저는 한국어를 몰라요'],
                a: 0,
                why: 'I’m from ~ = ~에서 왔어요.'
              },
              {
                type: 'build',
                q: '“내 이름은 모찌예요” 를 영어로',
                answer: ['My', 'name', 'is', 'Mochi'],
                extra: ['am'],
                why: '이름에는 am 이 아니라 is 를 써요.'
              },
              {
                type: 'match',
                q: '짝을 맞춰 보세요',
                pairs: [
                  ['I', '나'],
                  ['You', '너'],
                  ['We', '우리'],
                  ['They', '그들']
                ],
                why: '주어 대명사 네 가지, 꼭 기억해요!'
              },
              {
                type: 'choice',
                q: '“How are you?” 에 알맞은 대답은?',
                options: ['I’m good, thank you!', 'My name is Coco', 'See you tomorrow', 'Where is it?'],
                a: 0,
                why: 'How are you? 에는 I’m good / I’m fine 으로 답해요.'
              }
            ]
          }
        ]
      },
      {
        id: 'en-u2',
        title: '카페 · 여행',
        icon: '☕',
        accent: 'peach',
        desc: '주문하고 길 찾기',
        lessons: [
          {
            id: 'en-u2-l1',
            title: '카페에서 주문',
            icon: '🥐',
            qs: [
              {
                type: 'choice',
                q: '“I’d like a latte, please” 의 뜻은?',
                options: ['라떼 한 잔 주세요', '라떼는 맛없어요', '라떼가 어디 있어요', '라떼 두 잔이요'],
                a: 0,
                why: 'I’d like ~, please = ~ 주세요 (공손한 주문).'
              },
              {
                type: 'choice',
                q: '“For here or to go?” 는 무슨 뜻일까요?',
                options: ['드시고 가세요, 포장인가요?', '계산은 어디서 하나요?', '영업 중인가요?', '몇 명이세요?'],
                a: 0,
                why: '카페에서 매장 식사인지 포장인지 물어보는 말이에요.'
              },
              {
                type: 'build',
                q: '“커피 한 잔 주세요” 를 영어로',
                answer: ['Can', 'I', 'get', 'a', 'coffee', 'please'],
                extra: ['want'],
                why: 'Can I get a coffee, please? — 카페 필수 문장!'
              },
              {
                type: 'match',
                q: '짝을 맞춰 보세요',
                pairs: [
                  ['coffee', '커피'],
                  ['water', '물'],
                  ['tea', '차'],
                  ['cake', '케이크']
                ],
                why: '메뉴 단어는 여행에서 가장 많이 써요.'
              },
              {
                type: 'choice',
                q: '“How much is it?” 의 뜻은?',
                options: ['얼마예요?', '뭐예요?', '어디예요?', '몇 시예요?'],
                a: 0,
                why: 'How much = 얼마. 가격을 물을 때 써요.'
              }
            ]
          },
          {
            id: 'en-u2-l2',
            title: '공항과 길 찾기',
            icon: '✈️',
            qs: [
              {
                type: 'choice',
                q: '“Where is the gate?” 의 뜻은?',
                options: ['게이트가 어디예요?', '게이트가 몇 번이에요?', '게이트가 닫혔어요', '게이트로 가 주세요'],
                a: 0,
                why: 'Where is ~? = ~가 어디예요?'
              },
              {
                type: 'choice',
                q: '“I’m lost” 의 뜻은?',
                options: ['길을 잃었어요', '지금 출발해요', '저는 여기 살아요', '표를 샀어요'],
                a: 0,
                why: 'lost = 길을 잃은. 여행 중 긴급 표현이에요.'
              },
              {
                type: 'build',
                q: '“기차역은 어디예요?” 를 영어로',
                answer: ['Where', 'is', 'the', 'train', 'station'],
                extra: ['When'],
                why: 'Where is the train station? — 장소를 물을 때!'
              },
              {
                type: 'match',
                q: '짝을 맞춰 보세요',
                pairs: [
                  ['airport', '공항'],
                  ['station', '역'],
                  ['ticket', '표'],
                  ['passport', '여권']
                ],
                why: '여행 필수 단어 네 가지예요.'
              },
              {
                type: 'choice',
                q: '“Turn left” 의 뜻은?',
                options: ['왼쪽으로 도세요', '오른쪽으로 도세요', '직진하세요', '멈추세요'],
                a: 0,
                why: 'turn = 돌다, left = 왼쪽.'
              }
            ]
          }
        ]
      },
      {
        id: 'en-u3',
        title: '일상 표현',
        icon: '🌤️',
        accent: 'mint',
        desc: '매일 쓰는 말',
        lessons: [
          {
            id: 'en-u3-l1',
            title: '하루 루틴',
            icon: '⏰',
            qs: [
              {
                type: 'choice',
                q: '“I’m tired” 의 뜻은?',
                options: ['나 피곤해', '나 배불러', '나 화났어', '나 심심해'],
                a: 0,
                why: 'tired = 피곤한.'
              },
              {
                type: 'choice',
                q: '“Let’s take a break” 의 뜻은?',
                options: ['잠깐 쉬자', '산책하자', '집에 가자', '사진 찍자'],
                a: 0,
                why: 'take a break = 쉬다.'
              },
              {
                type: 'build',
                q: '“나 지금 일하고 있어” 를 영어로',
                answer: ['I', 'am', 'working', 'now'],
                extra: ['work'],
                why: '지금 하고 있는 일은 am + -ing 로 말해요.'
              },
              {
                type: 'match',
                q: '짝을 맞춰 보세요',
                pairs: [
                  ['work', '일하다'],
                  ['sleep', '자다'],
                  ['eat', '먹다'],
                  ['walk', '걷다']
                ],
                why: '하루를 이루는 동사들이에요.'
              },
              {
                type: 'choice',
                q: '“See you tomorrow” 의 뜻은?',
                options: ['내일 봐', '어제 봤어', '지금 봐', '매일 봐'],
                a: 0,
                why: 'tomorrow = 내일.'
              }
            ]
          },
          {
            id: 'en-u3-l2',
            title: '감정과 리액션',
            icon: '💭',
            qs: [
              {
                type: 'choice',
                q: '“That’s so cute!” 의 뜻은?',
                options: ['너무 귀엽다!', '너무 무섭다', '너무 시끄럽다', '너무 비싸다'],
                a: 0,
                why: 'cute = 귀여운. 칭찬할 때 자주 써요.'
              },
              {
                type: 'choice',
                q: '“I’m so happy” 의 뜻은?',
                options: ['나 너무 행복해', '나 너무 슬퍼', '나 너무 바빠', '나 너무 졸려'],
                a: 0,
                why: 'happy = 행복한.'
              },
              {
                type: 'build',
                q: '“나 너가 보고 싶어” 를 영어로',
                answer: ['I', 'miss', 'you'],
                extra: ['need'],
                why: 'miss = 그리워하다. I miss you!'
              },
              {
                type: 'match',
                q: '짝을 맞춰 보세요',
                pairs: [
                  ['happy', '행복한'],
                  ['sad', '슬픈'],
                  ['funny', '웃긴'],
                  ['hungry', '배고픈']
                ],
                why: '기분을 말하는 형용사들이에요.'
              },
              {
                type: 'choice',
                q: '“No way!” 와 가장 가까운 뜻은?',
                options: ['말도 안 돼!', '좋아!', '조용히 해!', '잘했어!'],
                a: 0,
                why: 'No way! 는 놀라움을 담은 “말도 안 돼!” 예요.'
              }
            ]
          }
        ]
      },
      {
        id: 'en-u4',
        title: '약속과 대화',
        icon: '💬',
        accent: 'pink',
        desc: '둘이 쓰는 말',
        lessons: [
          {
            id: 'en-u4-l1',
            title: '약속 잡기',
            icon: '📅',
            qs: [
              {
                type: 'choice',
                q: '“Are you free tonight?” 의 뜻은?',
                options: ['오늘 밤 시간 있어?', '오늘 밤 바빠?', '오늘 밤 뭐 해?', '오늘 밤 어디야?'],
                a: 0,
                why: 'free = 시간이 비는. 약속을 잡을 때 물어요.'
              },
              {
                type: 'choice',
                q: '“Let’s meet at seven” 의 뜻은?',
                options: ['7시에 만나자', '7시에 출발하자', '7시에 먹자', '7시까지 기다려'],
                a: 0,
                why: 'meet at + 시간 = ~시에 만나다.'
              },
              {
                type: 'build',
                q: '“우리 영화 보자” 를 영어로',
                answer: ['Let', 'us', 'watch', 'a', 'movie'],
                extra: ['see'],
                why: 'Let us = Let’s. 영화는 watch 를 써요.'
              },
              {
                type: 'match',
                q: '짝을 맞춰 보세요',
                pairs: [
                  ['date', '데이트'],
                  ['movie', '영화'],
                  ['dinner', '저녁 식사'],
                  ['together', '함께']
                ],
                why: '데이트에 꼭 필요한 단어들이에요.'
              },
              {
                type: 'choice',
                q: '“I’ll pick you up at 6” 의 뜻은?',
                options: ['6시에 데리러 갈게', '6시에 보내 줄게', '6시에 도착할게', '6시에 전화할게'],
                a: 0,
                why: 'pick up = 데리러 가다.'
              }
            ]
          },
          {
            id: 'en-u4-l2',
            title: '칭찬과 마음',
            icon: '💌',
            qs: [
              {
                type: 'choice',
                q: '“You look beautiful today” 의 뜻은?',
                options: ['오늘 정말 예뻐 보여', '오늘 피곤해 보여', '오늘 키가 커 보여', '오늘 화나 보여'],
                a: 0,
                why: 'look + 형용사 = ~해 보이다.'
              },
              {
                type: 'choice',
                q: '“I like you a lot” 의 뜻은?',
                options: ['너를 많이 좋아해', '너를 잘 몰라', '너를 조금 좋아해', '너를 미워해'],
                a: 0,
                why: 'a lot = 많이.'
              },
              {
                type: 'build',
                q: '“나 너 사랑해” 를 영어로',
                answer: ['I', 'love', 'you'],
                extra: ['like'],
                why: '좋아함보다 깊은 마음은 love 로 말해요.'
              },
              {
                type: 'match',
                q: '짝을 맞춰 보세요',
                pairs: [
                  ['love', '사랑'],
                  ['heart', '마음'],
                  ['pretty', '예쁜'],
                  ['forever', '영원히']
                ],
                why: '마음을 전하는 단어들이에요.'
              },
              {
                type: 'choice',
                q: '“Will you be my partner?” 의 뜻은?',
                options: ['내 짝이 되어 줄래?', '내 친구를 소개할까?', '내일 만날까?', '내 물건이야?'],
                a: 0,
                why: 'partner = 짝, 동반자.'
              }
            ]
          }
        ]
      }
    ]
  };

  /* ---------- 일본어 ---------- */
  var JA = {
    id: 'ja',
    name: '일본어',
    sub: '일본 일본어',
    emoji: '🇯🇵',
    flag: '🇯🇵',
    region: '일본',
    accent: 'pink',
    units: [
      {
        id: 'ja-u1',
        title: 'きほん あいさつ',
        icon: '👋',
        accent: 'pink',
        desc: '기본 인사',
        lessons: [
          {
            id: 'ja-u1-l1',
            title: '첫 만남',
            icon: '🌸',
            qs: [
              {
                type: 'choice',
                q: '「こんにちは」 의 뜻은?',
                hint: '낮 인사',
                options: ['안녕하세요', '잘 자요', '맛있어요', '미안해요'],
                a: 0,
                why: 'こんにちは 는 낮에 쓰는 “안녕하세요” 예요.'
              },
              {
                type: 'choice',
                q: '「はじめまして」 는 언제 쓸까요?',
                options: ['처음 만났을 때', '헤어질 때', '밥 먹을 때', '고마울 때'],
                a: 0,
                why: 'はじめまして = 처음 뵙겠습니다.'
              },
              {
                type: 'build',
                q: '「저는 진아입니다」 를 일본어로',
                answer: ['わたし', 'は', 'ジナ', 'です'],
                extra: ['か'],
                why: 'わたしは ジナです。 — 자기소개의 기본형이에요.'
              },
              {
                type: 'match',
                q: '짝을 맞춰 보세요',
                pairs: [
                  ['おはよう', '좋은 아침'],
                  ['こんばんは', '좋은 저녁'],
                  ['おやすみ', '잘 자'],
                  ['さようなら', '안녕히 가세요']
                ],
                why: '시간대마다 인사가 달라요.'
              },
              {
                type: 'choice',
                q: '「ありがとう」 의 뜻은?',
                options: ['고마워', '미안해', '안녕', '괜찮아'],
                a: 0,
                why: 'ありがとう = 고마워. 정중하게는 ありがとうございます.'
              }
            ]
          },
          {
            id: 'ja-u1-l2',
            title: '자기소개',
            icon: '🪪',
            qs: [
              {
                type: 'choice',
                q: '「わたしはココです」 의 뜻은?',
                options: ['저는 코코예요', '저는 코코를 좋아해요', '코코는 어디예요', '저는 코코가 아니에요'],
                a: 0,
                why: 'わたしは ~です = 저는 ~입니다.'
              },
              {
                type: 'choice',
                q: '「おなまえは？」 의 뜻은?',
                options: ['이름이 뭐예요?', '몇 살이에요?', '어디예요?', '뭐 먹을래요?'],
                a: 0,
                why: 'なまえ = 이름.'
              },
              {
                type: 'build',
                q: '「저는 한국 사람입니다」 를 일본어로',
                answer: ['わたし', 'は', 'かんこくじん', 'です'],
                extra: ['の'],
                why: 'かんこくじん = 한국인.'
              },
              {
                type: 'match',
                q: '짝을 맞춰 보세요',
                pairs: [
                  ['ともだち', '친구'],
                  ['せんせい', '선생님'],
                  ['かぞく', '가족'],
                  ['こいびと', '연인']
                ],
                why: '사람을 부르는 말들이에요.'
              },
              {
                type: 'choice',
                q: '「よろしくおねがいします」 의 뜻은?',
                options: ['잘 부탁드려요', '실례합니다', '괜찮아요', '모르겠어요'],
                a: 0,
                why: '자기소개 끝에 붙이는 인사예요.'
              }
            ]
          }
        ]
      },
      {
        id: 'ja-u2',
        title: 'カフェ・旅行',
        icon: '☕',
        accent: 'peach',
        desc: '주문하고 길 찾기',
        lessons: [
          {
            id: 'ja-u2-l1',
            title: '카페에서',
            icon: '🍰',
            qs: [
              {
                type: 'choice',
                q: '「コーヒーをください」 의 뜻은?',
                options: ['커피 주세요', '커피 필요 없어요', '커피 어디예요?', '커피 두 잔이요'],
                a: 0,
                why: '~をください = ~을 주세요.'
              },
              {
                type: 'choice',
                q: '「いくらですか」 의 뜻은?',
                options: ['얼마예요?', '뭐예요?', '어디예요?', '언제예요?'],
                a: 0,
                why: 'いくら = 얼마. 가격을 물을 때 써요.'
              },
              {
                type: 'build',
                q: '「물 한 잔 주세요」 를 일본어로',
                answer: ['みず', 'を', 'ください'],
                extra: ['が'],
                why: '목적어 뒤에는 を 를 붙여요.'
              },
              {
                type: 'match',
                q: '짝을 맞춰 보세요',
                pairs: [
                  ['コーヒー', '커피'],
                  ['ケーキ', '케이크'],
                  ['おちゃ', '차'],
                  ['みず', '물']
                ],
                why: '카페 메뉴 단어예요.'
              },
              {
                type: 'choice',
                q: '「おいしい！」 의 뜻은?',
                options: ['맛있다!', '귀엽다!', '비싸다!', '춥다!'],
                a: 0,
                why: 'おいしい = 맛있는.'
              }
            ]
          },
          {
            id: 'ja-u2-l2',
            title: '여행 길찾기',
            icon: '🚉',
            qs: [
              {
                type: 'choice',
                q: '「えきはどこですか」 의 뜻은?',
                options: ['역은 어디예요?', '역은 몇 시예요?', '역에 가 주세요', '역이 아니에요'],
                a: 0,
                why: 'どこ = 어디. えき = 역.'
              },
              {
                type: 'choice',
                q: '「きっぷをください」 의 뜻은?',
                options: ['표를 주세요', '표를 잃어버렸어요', '표가 비싸요', '표를 봤어요'],
                a: 0,
                why: 'きっぷ = 표.'
              },
              {
                type: 'build',
                q: '「오른쪽으로 가 주세요」 를 일본어로',
                answer: ['みぎ', 'へ', 'いって', 'ください'],
                extra: ['ひだり'],
                why: 'みぎ = 오른쪽, ひだり = 왼쪽이에요.'
              },
              {
                type: 'match',
                q: '짝을 맞춰 보세요',
                pairs: [
                  ['くうこう', '공항'],
                  ['でんしゃ', '전철'],
                  ['ホテル', '호텔'],
                  ['パスポート', '여권']
                ],
                why: '여행 필수 단어예요.'
              },
              {
                type: 'choice',
                q: '「まっすぐ」 의 뜻은?',
                options: ['곧장', '왼쪽', '오른쪽', '뒤로'],
                a: 0,
                why: '길 안내에서 자주 들려요.'
              }
            ]
          }
        ]
      },
      {
        id: 'ja-u3',
        title: '日常表現',
        icon: '🌤️',
        accent: 'mint',
        desc: '매일 쓰는 말',
        lessons: [
          {
            id: 'ja-u3-l1',
            title: '하루 루틴',
            icon: '⏰',
            qs: [
              {
                type: 'choice',
                q: '「つかれた」 의 뜻은?',
                options: ['피곤해', '배고파', '졸려', '신나'],
                a: 0,
                why: 'つかれた = 지쳤어, 피곤해.'
              },
              {
                type: 'choice',
                q: '「ちょっとやすもう」 의 뜻은?',
                options: ['잠깐 쉬자', '잠깐 나가자', '조금 먹자', '빨리 가자'],
                a: 0,
                why: 'やすむ = 쉬다.'
              },
              {
                type: 'build',
                q: '「나 지금 자고 있어」 를 일본어로',
                answer: ['いま', 'ねて', 'いる'],
                extra: ['たべて'],
                why: 'ねる = 자다. 지금 ~하는 중은 ている 로 말해요.'
              },
              {
                type: 'match',
                q: '짝을 맞춰 보세요',
                pairs: [
                  ['しごと', '일'],
                  ['ねる', '자다'],
                  ['たべる', '먹다'],
                  ['あるく', '걷다']
                ],
                why: '하루를 이루는 동사들이에요.'
              },
              {
                type: 'choice',
                q: '「またあした」 의 뜻은?',
                options: ['내일 또 봐', '어제 봤어', '오늘 봐', '매일 봐'],
                a: 0,
                why: 'また = 또, あした = 내일.'
              }
            ]
          },
          {
            id: 'ja-u3-l2',
            title: '감정과 리액션',
            icon: '💭',
            qs: [
              {
                type: 'choice',
                q: '「かわいい！」 의 뜻은?',
                options: ['귀엽다!', '무섭다!', '시끄럽다!', '비싸다!'],
                a: 0,
                why: 'かわいい = 귀여운.'
              },
              {
                type: 'choice',
                q: '「うれしい」 의 뜻은?',
                options: ['기뻐', '슬퍼', '졸려', '바빠'],
                a: 0,
                why: 'うれしい = 기쁜.'
              },
              {
                type: 'build',
                q: '「나 너를 좋아해」 를 일본어로',
                answer: ['わたし', 'は', 'あなた', 'が', 'すき'],
                extra: ['きらい'],
                why: 'すき = 좋아함, きらい = 싫어함이에요.'
              },
              {
                type: 'match',
                q: '짝을 맞춰 보세요',
                pairs: [
                  ['たのしい', '즐거운'],
                  ['かなしい', '슬픈'],
                  ['おもしろい', '재미있는'],
                  ['おなかすいた', '배고픈']
                ],
                why: '기분을 말하는 형용사예요.'
              },
              {
                type: 'choice',
                q: '「うそ！」 와 가장 가까운 뜻은?',
                options: ['말도 안 돼!', '좋아!', '조용히 해!', '잘했어!'],
                a: 0,
                why: 'うそ = 거짓말. 놀랐을 때 “말도 안 돼!” 로 써요.'
              }
            ]
          }
        ]
      },
      {
        id: 'ja-u4',
        title: 'やくそく・かいわ',
        icon: '💬',
        accent: 'pink',
        desc: '둘이 쓰는 말',
        lessons: [
          {
            id: 'ja-u4-l1',
            title: '약속 잡기',
            icon: '📅',
            qs: [
              {
                type: 'choice',
                q: '「あしたひま？」 의 뜻은?',
                options: ['내일 시간 있어?', '내일 바빠?', '내일 뭐 해?', '내일 어디야?'],
                a: 0,
                why: 'ひま = 한가한, 시간이 있는.'
              },
              {
                type: 'choice',
                q: '「しちじにあおう」 의 뜻은?',
                options: ['7시에 만나자', '7시에 출발하자', '7시에 먹자', '7시에 전화하자'],
                a: 0,
                why: 'あう = 만나다.'
              },
              {
                type: 'build',
                q: '「우리 영화 보자」 를 일본어로',
                answer: ['えいが', 'を', 'みよう'],
                extra: ['たべよう'],
                why: 'みる = 보다. みよう = 보자.'
              },
              {
                type: 'match',
                q: '짝을 맞춰 보세요',
                pairs: [
                  ['デート', '데이트'],
                  ['えいが', '영화'],
                  ['ごはん', '밥'],
                  ['いっしょに', '함께']
                ],
                why: '데이트에 꼭 필요한 단어예요.'
              },
              {
                type: 'choice',
                q: '「むかえにいくよ」 의 뜻은?',
                options: ['데리러 갈게', '보내 줄게', '기다릴게', '전화할게'],
                a: 0,
                why: 'むかえにいく = 데리러 가다.'
              }
            ]
          },
          {
            id: 'ja-u4-l2',
            title: '칭찬과 마음',
            icon: '💌',
            qs: [
              {
                type: 'choice',
                q: '「きょう、かわいいね」 의 뜻은?',
                options: ['오늘 예쁘다', '오늘 피곤해 보여', '오늘 키가 커 보여', '오늘 화나 보여'],
                a: 0,
                why: 'きょう = 오늘.'
              },
              {
                type: 'choice',
                q: '「すきです」 의 뜻은?',
                options: ['좋아해요', '싫어해요', '몰라요', '괜찮아요'],
                a: 0,
                why: 'すき = 좋아함.'
              },
              {
                type: 'build',
                q: '「너를 사랑해」 를 일본어로',
                answer: ['あなた', 'を', 'あいしてる'],
                extra: ['きらい'],
                why: 'あいしてる = 사랑하고 있어.'
              },
              {
                type: 'match',
                q: '짝을 맞춰 보세요',
                pairs: [
                  ['あい', '사랑'],
                  ['こころ', '마음'],
                  ['かわいい', '귀여운'],
                  ['ずっと', '영원히']
                ],
                why: '마음을 전하는 단어예요.'
              },
              {
                type: 'choice',
                q: '「わたしのパートナーになってくれる？」 의 뜻은?',
                options: ['내 파트너가 되어 줄래?', '내 친구를 소개할까?', '내일 만날까?', '내 물건이야?'],
                a: 0,
                why: 'パートナー = 파트너, 짝.'
              }
            ]
          }
        ]
      }
    ]
  };

  /* =========================================================
     리스닝 · 스피킹 문제 만들기
     - 기존 문제의 문장을 그대로 활용해 레슨마다
       '듣고 뜻 고르기(listen)' + '따라 말하기(speak)' 를 끼워 넣습니다.
     - 문장을 새로 짓지 않아 학습 흐름(만들기 → 듣기 → 말하기)이 이어져요.
     ========================================================= */
  function quoteOf(s) {
    var m = String(s || '').match(/[“「]([^”」]+)[”」]/);
    return m ? String(m[1]).trim() : '';
  }
  function isForeign(text, langId) {
    if (!text) return false;
    if (langId === 'ja') return /[\u3040-\u30ff\u4e00-\u9fff]/.test(text);
    return /[A-Za-z]/.test(text);
  }

  function augmentTrack(t) {
    var i, j, k;
    var allKo = [];

    /* 1) 기존 문제에 발음용 문장(audio)을 붙입니다 */
    for (i = 0; i < t.units.length; i++) {
      for (j = 0; j < t.units[i].lessons.length; j++) {
        var qs = t.units[i].lessons[j].qs;
        for (k = 0; k < qs.length; k++) {
          var q = qs[k];
          if (q.type === 'build') {
            q.ko = quoteOf(q.q);
            q.audio = (t.id === 'ja') ? (q.answer || []).join('') : (q.answer || []).join(' ');
            if (q.ko) allKo.push(q.ko);
          } else if (q.type === 'choice' && !q.audio) {
            var quoted = quoteOf(q.q);
            if (isForeign(quoted, t.id)) q.audio = quoted;
          }
        }
      }
    }

    /* 2) 레슨마다 듣기·말하기 문제를 '문장 만들기' 바로 뒤에 넣습니다 */
    var seq = 0;
    for (i = 0; i < t.units.length; i++) {
      for (j = 0; j < t.units[i].lessons.length; j++) {
        var lesson = t.units[i].lessons[j];
        var build = null, at = -1;
        for (k = 0; k < lesson.qs.length; k++) {
          if (lesson.qs[k].type === 'build') { build = lesson.qs[k]; at = k; }
        }
        if (!build || !build.audio || !build.ko) continue;

        /* 보기 3개: 같은 트랙의 다른 레슨 문장 뜻에서 고정된 순서로 고릅니다 */
        var pool = [];
        for (k = 0; k < allKo.length; k++) if (allKo[k] !== build.ko && pool.indexOf(allKo[k]) < 0) pool.push(allKo[k]);
        var picks = [];
        if (pool.length) {
          for (k = 0; picks.length < 3 && k < pool.length * 2 + 6; k++) {
            var cand = pool[(seq * 3 + k) % pool.length];
            if (cand && picks.indexOf(cand) < 0) picks.push(cand);
          }
        }
        var opts = picks.slice(0, 3);
        var pos = seq % 4;
        if (pos > opts.length) pos = opts.length;
        opts.splice(pos, 0, build.ko);

        var listen = {
          type: 'listen',
          audio: build.audio,
          ko: build.ko,
          q: '잘 듣고, 무슨 뜻인지 골라 보세요',
          hint: '다시 듣기 · 천천히 듣기 버튼을 마음껏 눌러도 돼요',
          options: opts,
          a: pos,
          why: '\u201c' + build.audio + '\u201d \u2014 ' + build.ko + ' 라는 뜻이에요.'
        };

        var speak = {
          type: 'speak',
          audio: build.audio,
          ko: build.ko,
          q: '이 문장을 소리 내어 말해 보세요',
          hint: '먼저 듣고, 마이크를 눌러 따라 말해요',
          why: '\u201c' + build.audio + '\u201d \u2014 ' + build.ko
        };

        lesson.qs.splice(at + 1, 0, listen, speak);
        seq++;
      }
    }
  }

  /* =========================================================
     연령 단계(7~12세) 합치기
     curriculum.js 의 단계 소개·새 유닛을 붙이고,
     유닛을 단계 순서대로 정리합니다.
     ========================================================= */
  function applyStages(t, extra) {
    if (!extra) return;
    t.stages = extra.stages || [];
    var stageMap = extra.stageMap || {};
    var order = extra.order || [];

    t.units.forEach(function (u) {
      if (stageMap[u.id]) u.stage = stageMap[u.id];
      if (!u.stage) u.stage = 7;
    });
    (extra.units || []).forEach(function (u) { t.units.push(u); });

    t.units.sort(function (a, b) {
      var ia = order.indexOf(a.id), ib = order.indexOf(b.id);
      if (ia < 0) ia = 999;
      if (ib < 0) ib = 999;
      return ia - ib;
    });
    if (!t.stages.length) {
      t.stages = [{ age: 7, label: '7세', level: '입문', sub: '', desc: '' }];
    }
  }

  applyStages(EN, window.STAGE_DATA && window.STAGE_DATA.en);
  applyStages(JA, window.STAGE_DATA && window.STAGE_DATA.ja);

  augmentTrack(EN);
  augmentTrack(JA);

  window.LESSON_DATA = { en: EN, ja: JA };
})();
