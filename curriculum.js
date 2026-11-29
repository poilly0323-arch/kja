/* =========================================================
   curriculum.js — 연령 단계(7세 ~ 12세) 학습 과정
   미국 영어 · 일본 일본어를 각각 초1~초6 눈높이로 나눈 6단계.
   단계마다 유닛 2개 × 레슨 2개 = 4레슨, 모두 24레슨.
   (기존 8레슨은 그대로 살아 있고, 각 단계에 알맞게 들어갑니다)
   data.js 가 이 내용을 합친 뒤 듣기·말하기 문제를 붙여 줍니다.
   ========================================================= */
(function () {
  'use strict';

  /* ---------------- 단계 소개 ---------------- */
  var EN_STAGES = [
    { age: 7, label: '7세', level: '입문', sub: '알파벳 · 인사 · 숫자 · 색깔', desc: '알파벳과 첫 인사, 숫자와 색깔, 가족과 동물 이름을 익혀요' },
    { age: 8, label: '8세', level: '기초', sub: '학교 · 요일 · 날씨 · 음식', desc: '학교 물건과 요일, 날씨, 좋아하는 음식과 놀이를 말해요' },
    { age: 9, label: '9세', level: '기본', sub: '시간 · 길 · 감정 · 동사', desc: '시계 보기와 길 묻기, 감정과 지금 하는 일을 말해요' },
    { age: 10, label: '10세', level: '발전', sub: '비교 · 이유 · 여행 · 쇼핑', desc: '더 크다·왜냐하면, 여행과 쇼핑 회화, 자연과 과학 어휘를 배워요' },
    { age: 11, label: '11세', level: '심화', sub: '계획 · 경험 · 의견', desc: '미래 계획과 경험, 내 의견을 문장으로 말해요' },
    { age: 12, label: '12세', level: '완성', sub: '이야기 · 뉴스 · 논리', desc: '짧은 글과 뉴스를 읽고, 생각을 논리적으로 이어 말해요' }
  ];

  var JA_STAGES = [
    { age: 7, label: '7세', level: '입문', sub: '히라가나 · 인사 · 숫자', desc: '히라가나와 첫 인사, 숫자와 가족 이름을 익혀요' },
    { age: 8, label: '8세', level: '기초', sub: '학교 · 요일 · 날씨 · 음식', desc: '학교 물건과 요일, 날씨, 좋아하는 음식과 놀이를 말해요' },
    { age: 9, label: '9세', level: '기본', sub: '시간 · 길 · 감정 · 동사', desc: '몇 시인지, 길 묻기, 감정과 지금 하는 일을 말해요' },
    { age: 10, label: '10세', level: '발전', sub: '비교 · 이유 · 여행 · 쇼핑', desc: '비교하기와 이유 말하기, 여행·쇼핑 회화를 배워요' },
    { age: 11, label: '11세', level: '심화', sub: '계획 · 경험 · 의견', desc: '계획과 경험, 내 의견을 정중체로 말해요' },
    { age: 12, label: '12세', level: '완성', sub: '이야기 · 뉴스 · 논리', desc: '짧은 이야기와 뉴스를 읽고 생각을 이어 말해요' }
  ];

  /* ---------------- 영어 : 새 유닛 ---------------- */
  var EN_UNITS = [

    /* ===== 7세 · 2 ===== */
    {
      id: 'en-u5', stage: 7, title: '알파벳과 숫자', icon: '🔤', accent: 'mint',
      desc: 'A부터 Z, 하나 둘 셋',
      lessons: [
        {
          id: 'en-u5-l1', title: '알파벳 A~F', icon: '🅰️',
          qs: [
            {
              type: 'choice',
              q: '“A is for apple” 의 뜻은?',
              hint: '알파벳과 단어를 이어 봐요',
              options: ['A는 사과의 A예요', 'A는 사과를 좋아해요', '사과는 A예요?', 'A는 사과가 아니에요'],
              a: 0,
              why: 'apple 은 A로 시작하는 대표 단어예요.'
            },
            {
              type: 'choice',
              q: '‘고양이’ 를 영어로 하면?',
              options: ['cat', 'dog', 'car', 'cup'],
              a: 0,
              why: '고양이는 cat, 강아지는 dog 예요.'
            },
            {
              type: 'build',
              q: '“이것은 고양이예요” 를 영어로 만들어 보세요',
              answer: ['This', 'is', 'a', 'cat'],
              extra: ['dog'],
              why: 'This is a ~ = 이것은 ~예요.'
            },
            {
              type: 'match',
              q: '짝을 맞춰 보세요',
              pairs: [
                ['apple', '사과'],
                ['book', '책'],
                ['cat', '고양이'],
                ['dog', '강아지']
              ],
              why: 'A·B·C로 시작하는 단어들이에요.'
            },
            {
              type: 'choice',
              q: '“B is for book” 에서 book 은?',
              options: ['책', '공', '비', '바나나'],
              a: 0,
              why: 'book 은 책이에요. B로 시작해요.'
            }
          ]
        },
        {
          id: 'en-u5-l2', title: '숫자 1~10', icon: '🔢',
          qs: [
            {
              type: 'choice',
              q: '“three” 는 숫자 몇일까요?',
              options: ['3', '2', '5', '4'],
              a: 0,
              why: 'one, two, three — 셋은 three 예요.'
            },
            {
              type: 'choice',
              q: '‘다섯’ 을 영어로 하면?',
              options: ['five', 'four', 'nine', 'seven'],
              a: 0,
              why: 'four 4, five 5, seven 7, nine 9 예요.'
            },
            {
              type: 'build',
              q: '“나는 숫자 다섯을 좋아해요” 를 영어로',
              answer: ['I', 'like', 'the', 'number', 'five'],
              extra: ['six'],
              why: 'the number five = 숫자 5 예요.'
            },
            {
              type: 'match',
              q: '숫자와 뜻을 맞춰 보세요',
              pairs: [
                ['one', '하나'],
                ['two', '둘'],
                ['ten', '열'],
                ['seven', '일곱']
              ],
              why: '하나부터 열까지 영어로 세어 봐요.'
            },
            {
              type: 'choice',
              q: '“I have two cats” 의 뜻은?',
              options: ['나는 고양이 두 마리가 있어요', '나는 고양이를 좋아해요', '고양이는 두 살이에요', '나는 개 두 마리가 있어요'],
              a: 0,
              why: 'I have ~ = 나는 ~을 가지고 있어요.'
            }
          ]
        }
      ]
    },

    /* ===== 8세 · 1 ===== */
    {
      id: 'en-u6', stage: 8, title: '학교와 요일', icon: '🏫', accent: 'blue',
      desc: '학교 물건과 요일·날씨',
      lessons: [
        {
          id: 'en-u6-l1', title: '학교 물건', icon: '✏️',
          qs: [
            {
              type: 'choice',
              q: '“This is my pencil” 의 뜻은?',
              options: ['이것은 내 연필이에요', '이것은 내 가방이에요', '이것은 내 책상이에요', '나는 연필이 좋아요'],
              a: 0,
              why: 'This is my ~ = 이것은 내 ~예요.'
            },
            {
              type: 'choice',
              q: '‘가위’ 를 영어로 하면?',
              options: ['scissors', 'school', 'skirt', 'spoon'],
              a: 0,
              why: '가위는 scissors, 학교는 school 이에요.'
            },
            {
              type: 'build',
              q: '“이것은 내 가방이에요” 를 영어로',
              answer: ['This', 'is', 'my', 'bag'],
              extra: ['your'],
              why: 'my 는 ‘내’, your 는 ‘네’ 예요.'
            },
            {
              type: 'match',
              q: '학교 물건 짝을 맞춰 보세요',
              pairs: [
                ['pencil', '연필'],
                ['eraser', '지우개'],
                ['ruler', '자'],
                ['crayon', '크레용']
              ],
              why: '책상 위 물건들을 영어로 말해 봐요.'
            },
            {
              type: 'choice',
              q: '“Open your book, please” 의 뜻은?',
              options: ['책을 펴 주세요', '책을 닫아 주세요', '책이 어디에 있어요?', '책을 사 주세요'],
              a: 0,
              why: 'open 은 ‘열다’, please 는 ‘부디’ 예요.'
            }
          ]
        },
        {
          id: 'en-u6-l2', title: '요일과 날씨', icon: '🌤️',
          qs: [
            {
              type: 'choice',
              q: '“Today is Monday” 의 뜻은?',
              options: ['오늘은 월요일이에요', '오늘은 화요일이에요', '내일은 월요일이에요', '오늘은 일요일이에요'],
              a: 0,
              why: 'Monday 는 월요일이에요.'
            },
            {
              type: 'choice',
              q: '‘수요일’ 을 영어로 하면?',
              options: ['Wednesday', 'Tuesday', 'Thursday', 'Monday'],
              a: 0,
              why: 'Tuesday 화, Wednesday 수, Thursday 목 예요.'
            },
            {
              type: 'build',
              q: '“오늘은 맑아요” 를 영어로',
              answer: ['It', 'is', 'sunny', 'today'],
              extra: ['rainy'],
              why: '날씨는 It is ~ 로 말해요.'
            },
            {
              type: 'match',
              q: '날씨 짝을 맞춰 보세요',
              pairs: [
                ['sunny', '맑은'],
                ['rainy', '비 오는'],
                ['snowy', '눈 오는'],
                ['windy', '바람 부는']
              ],
              why: '날씨 말끝에 -y 를 붙이면 ‘~한’ 이 돼요.'
            },
            {
              type: 'choice',
              q: '비가 올 때 가장 알맞은 말은?',
              options: ['It’s rainy. Take your umbrella.', 'It’s sunny. Let’s swim.', 'I’m hungry.', 'Open the window, please.'],
              a: 0,
              why: '비 오는 날에는 우산(umbrella)을 챙겨요.'
            }
          ]
        }
      ]
    },

    /* ===== 8세 · 2 ===== */
    {
      id: 'en-u7', stage: 8, title: '음식과 취미', icon: '🍎', accent: 'peach',
      desc: '좋아하는 것을 말해요',
      lessons: [
        {
          id: 'en-u7-l1', title: '좋아하는 음식', icon: '🍕',
          qs: [
            {
              type: 'choice',
              q: '“I like pizza” 의 뜻은?',
              options: ['나는 피자를 좋아해요', '나는 피자를 싫어해요', '피자는 맛있어요?', '나는 피자를 먹어요'],
              a: 0,
              why: 'like 는 ‘좋아하다’ 예요.'
            },
            {
              type: 'choice',
              q: '‘나는 사과를 좋아하지 않아요’ 를 영어로 하면?',
              options: ['I don’t like apples', 'I like apples', 'Do you like apples?', 'I am an apple'],
              a: 0,
              why: 'don’t like = 좋아하지 않아요.'
            },
            {
              type: 'build',
              q: '“나는 아이스크림을 좋아해요” 를 영어로',
              answer: ['I', 'like', 'ice', 'cream'],
              extra: ['apple'],
              why: 'ice cream 은 두 단어를 붙여 써요.'
            },
            {
              type: 'match',
              q: '음식 짝을 맞춰 보세요',
              pairs: [
                ['milk', '우유'],
                ['bread', '빵'],
                ['rice', '밥'],
                ['juice', '주스']
              ],
              why: '식탁에서 자주 보는 음식들이에요.'
            },
            {
              type: 'choice',
              q: '친구에게 좋아하는지 물어보는 말은?',
              options: ['Do you like bananas?', 'I like bananas.', 'Bananas are yellow.', 'Yes, I am.'],
              a: 0,
              why: 'Do you like ~? 로 물어보고 Yes, I do. 로 답해요.'
            }
          ]
        },
        {
          id: 'en-u7-l2', title: '취미와 놀이', icon: '⚽',
          qs: [
            {
              type: 'choice',
              q: '“I can play the piano” 의 뜻은?',
              options: ['나는 피아노를 칠 수 있어요', '나는 피아노를 좋아해요', '나는 피아노를 사요', '피아노는 커요'],
              a: 0,
              why: 'can + 동사 = ~할 수 있어요.'
            },
            {
              type: 'choice',
              q: '‘나는 축구를 할 수 있어요’ 를 영어로 하면?',
              options: ['I can play soccer', 'I like soccer ball', 'I am soccer', 'I can’t play soccer'],
              a: 0,
              why: 'can’t 는 ‘할 수 없어요’ 예요.'
            },
            {
              type: 'build',
              q: '“같이 놀자” 를 영어로',
              answer: ['Let’s', 'play', 'together'],
              extra: ['sing'],
              why: 'Let’s ~ = ~하자.'
            },
            {
              type: 'match',
              q: '놀이 동작 짝을 맞춰 보세요',
              pairs: [
                ['sing', '노래하다'],
                ['dance', '춤추다'],
                ['draw', '그리다'],
                ['swim', '수영하다']
              ],
              why: '취미를 말할 때 쓰는 동사들이에요.'
            },
            {
              type: 'choice',
              q: '“Can you swim?” 에 알맞은 대답은?',
              options: ['Yes, I can.', 'Yes, I like.', 'No, I am not.', 'Yes, I do can.'],
              a: 0,
              why: 'Can 으로 물으면 can 으로 답해요.'
            }
          ]
        }
      ]
    },

    /* ===== 9세 · 2 ===== */
    {
      id: 'en-u8', stage: 9, title: '시간과 길', icon: '⏰', accent: 'mint',
      desc: '몇 시예요? 어디에 있어요?',
      lessons: [
        {
          id: 'en-u8-l1', title: '시계와 시간', icon: '🕘',
          qs: [
            {
              type: 'choice',
              q: '“It’s seven thirty” 는 몇 시일까요?',
              options: ['7시 30분', '6시 반', '7시', '3시 7분'],
              a: 0,
              why: 'seven thirty = 7시 30분이에요.'
            },
            {
              type: 'choice',
              q: '‘지금 몇 시예요?’ 를 영어로 하면?',
              options: ['What time is it now?', 'How old are you?', 'Where is the clock?', 'What is your name?'],
              a: 0,
              why: '시간을 물을 때는 What time is it? 예요.'
            },
            {
              type: 'build',
              q: '“나는 아홉 시에 자요” 를 영어로',
              answer: ['I', 'go', 'to', 'bed', 'at', 'nine'],
              extra: ['eight'],
              why: 'go to bed = 자러 가다, 시각 앞에는 at 을 써요.'
            },
            {
              type: 'match',
              q: '하루 때 짝을 맞춰 보세요',
              pairs: [
                ['morning', '아침'],
                ['afternoon', '오후'],
                ['evening', '저녁'],
                ['night', '밤']
              ],
              why: '하루를 네 부분으로 나눠 말해요.'
            },
            {
              type: 'choice',
              q: '“I am doing my homework” 의 뜻은?',
              options: ['나는 숙제를 하고 있어요', '나는 숙제를 했어요', '나는 숙제를 좋아해요', '나는 숙제가 없어요'],
              a: 0,
              why: 'am ~ing = 지금 ~하고 있어요.'
            }
          ]
        },
        {
          id: 'en-u8-l2', title: '길 묻고 답하기', icon: '🗺️',
          qs: [
            {
              type: 'choice',
              q: '“Where is the library?” 의 뜻은?',
              options: ['도서관이 어디에 있어요?', '도서관은 커요?', '도서관에 가요', '도서관이 좋아요'],
              a: 0,
              why: 'Where is ~? = ~이 어디에 있어요?'
            },
            {
              type: 'choice',
              q: '‘왼쪽으로 도세요’ 를 영어로 하면?',
              options: ['Turn left', 'Turn right', 'Go straight', 'Stop here'],
              a: 0,
              why: 'left 왼쪽, right 오른쪽, straight 곧장이에요.'
            },
            {
              type: 'build',
              q: '“공원은 학교 옆에 있어요” 를 영어로',
              answer: ['The', 'park', 'is', 'next', 'to', 'the', 'school'],
              extra: ['behind'],
              why: 'next to ~ = ~ 옆에.'
            },
            {
              type: 'match',
              q: '위치 말 짝을 맞춰 보세요',
              pairs: [
                ['next to', '옆에'],
                ['behind', '뒤에'],
                ['in front of', '앞에'],
                ['between', '사이에']
              ],
              why: '길을 알려 줄 때 꼭 쓰는 말들이에요.'
            },
            {
              type: 'choice',
              q: '“I went to the zoo yesterday” 는 언제 간 걸까요?',
              options: ['어제', '오늘', '내일', '지난주'],
              a: 0,
              why: 'went 는 go 의 과거형, yesterday 는 ‘어제’ 예요.'
            }
          ]
        }
      ]
    },

    /* ===== 10세 · 2 ===== */
    {
      id: 'en-u9', stage: 10, title: '비교와 이유', icon: '⚖️', accent: 'blue',
      desc: '더 크고, 왜 그런지',
      lessons: [
        {
          id: 'en-u9-l1', title: '더 크다, 더 빠르다', icon: '🐘',
          qs: [
            {
              type: 'choice',
              q: '“An elephant is bigger than a cat” 의 뜻은?',
              options: ['코끼리는 고양이보다 커요', '코끼리는 고양이만큼 커요', '고양이가 코끼리보다 커요', '코끼리는 고양이를 좋아해요'],
              a: 0,
              why: 'bigger than ~ = ~보다 더 커요.'
            },
            {
              type: 'choice',
              q: '‘이 책이 저 책보다 재미있어요’ 를 영어로 하면?',
              options: ['This book is more interesting than that one', 'This book is interesting that one', 'This book more fun', 'That book is the most fun'],
              a: 0,
              why: '긴 형용사는 more ~ than 으로 비교해요.'
            },
            {
              type: 'build',
              q: '“겨울은 여름보다 추워요” 를 영어로',
              answer: ['Winter', 'is', 'colder', 'than', 'summer'],
              extra: ['hotter'],
              why: 'cold → colder, hot → hotter 예요.'
            },
            {
              type: 'match',
              q: '비교하는 말 짝을 맞춰 보세요',
              pairs: [
                ['bigger', '더 큰'],
                ['faster', '더 빠른'],
                ['taller', '더 키 큰'],
                ['heavier', '더 무거운']
              ],
              why: '형용사에 -er 을 붙이면 ‘더 ~한’ 이 돼요.'
            },
            {
              type: 'choice',
              q: '가장 좋아하는 것을 말할 때 알맞은 문장은?',
              options: ['My favorite season is spring.', 'My favorite is more spring.', 'I favorite spring.', 'Spring is favorite more.'],
              a: 0,
              why: 'My favorite ~ is ... = 내가 가장 좋아하는 ~은 ...'
            }
          ]
        },
        {
          id: 'en-u9-l2', title: '왜? Because', icon: '❓',
          qs: [
            {
              type: 'choice',
              q: '“I’m happy because it’s my birthday” 의 뜻은?',
              options: ['내 생일이라서 행복해요', '생일이라서 슬퍼요', '생일이 언제예요?', '생일 파티를 해요'],
              a: 0,
              why: 'because 는 ‘왜냐하면 ~이기 때문에’ 예요.'
            },
            {
              type: 'choice',
              q: '이유를 물을 때 쓰는 말은?',
              options: ['Why?', 'When?', 'Who?', 'How many?'],
              a: 0,
              why: 'Why? 에는 Because ~ 로 답해요.'
            },
            {
              type: 'build',
              q: '“나는 배가 고파서 밥을 먹어요” 를 영어로',
              answer: ['I', 'eat', 'rice', 'because', 'I', 'am', 'hungry'],
              extra: ['tired'],
              why: 'because 뒤에는 이유가 오고, I am hungry 는 ‘배고파요’ 예요.'
            },
            {
              type: 'match',
              q: '이어 주는 말 짝을 맞춰 보세요',
              pairs: [
                ['because', '왜냐하면'],
                ['so', '그래서'],
                ['but', '그러지만'],
                ['and', '그리고']
              ],
              why: '문장과 문장을 이어 줄 때 써요.'
            },
            {
              type: 'choice',
              q: '“Why do you like winter?” 에 알맞은 대답은?',
              options: ['Because I can make a snowman.', 'Yes, I like it.', 'Winter is a season.', 'I am winter.'],
              a: 0,
              why: 'Why 로 물으면 Because 로 이유를 말해요.'
            }
          ]
        }
      ]
    },

    /* ===== 11세 · 2 ===== */
    {
      id: 'en-u10', stage: 11, title: '경험과 의견', icon: '💭', accent: 'peach',
      desc: '해 본 일, 내 생각',
      lessons: [
        {
          id: 'en-u10-l1', title: '해 본 적 있어요', icon: '🎠',
          qs: [
            {
              type: 'choice',
              q: '“I have been to Jeju” 의 뜻은?',
              options: ['나는 제주에 가 본 적이 있어요', '나는 지금 제주에 있어요', '나는 제주에 갈 거예요', '나는 제주를 좋아해요'],
              a: 0,
              why: 'have been to ~ = ~에 가 본 적이 있어요.'
            },
            {
              type: 'choice',
              q: '경험을 물을 때 알맞은 말은?',
              options: ['Have you ever tried this?', 'Do you try this now?', 'Are you try this?', 'Will you ever tried?'],
              a: 0,
              why: 'Have you ever ~? = ~해 본 적 있어요?'
            },
            {
              type: 'build',
              q: '“나는 그 영화를 아직 못 봤어요” 를 영어로',
              answer: ['I', 'have', 'not', 'seen', 'that', 'movie', 'yet'],
              extra: ['already'],
              why: 'have not seen = 아직 보지 않았다, yet 은 ‘아직’ 이에요.'
            },
            {
              type: 'match',
              q: '경험 말 짝을 맞춰 보세요',
              pairs: [
                ['already', '이미'],
                ['yet', '아직'],
                ['ever', '한 번이라도'],
                ['never', '한 번도 ~않다']
              ],
              why: '지금까지의 경험을 말할 때 쓰는 말들이에요.'
            },
            {
              type: 'choice',
              q: '“This is the first time I have made a cake” 의 뜻은?',
              options: ['케이크를 만든 게 처음이에요', '케이크를 자주 만들어요', '케이크를 만들고 싶어요', '케이크가 처음으로 맛없어요'],
              a: 0,
              why: 'the first time = 처음, have made 는 ‘만들어 봤다’ 예요.'
            }
          ]
        },
        {
          id: 'en-u10-l2', title: '내 생각 말하기', icon: '💬',
          qs: [
            {
              type: 'choice',
              q: '“In my opinion, we should walk” 의 뜻은?',
              options: ['내 생각에는 걸어가야 해요', '나는 걷기 싫어요', '우리는 걸었어요', '내가 걸을까요?'],
              a: 0,
              why: 'In my opinion = 내 생각에는, should = ~해야 해요.'
            },
            {
              type: 'choice',
              q: '의견을 묻는 말은?',
              options: ['What do you think?', 'What time is it?', 'Where do you live?', 'How old are you?'],
              a: 0,
              why: 'What do you think? = 어떻게 생각해요?'
            },
            {
              type: 'build',
              q: '“나는 그 계획에 동의해요” 를 영어로',
              answer: ['I', 'agree', 'with', 'that', 'plan'],
              extra: ['against'],
              why: 'agree with ~ = ~에 동의해요.'
            },
            {
              type: 'match',
              q: '생각 말 짝을 맞춰 보세요',
              pairs: [
                ['agree', '동의하다'],
                ['think', '생각하다'],
                ['maybe', '아마도'],
                ['sure', '물론']
              ],
              why: '의견을 말할 때 자주 쓰는 말들이에요.'
            },
            {
              type: 'choice',
              q: '“I don’t think so” 의 뜻은?',
              options: ['나는 그렇게 생각하지 않아요', '나는 그것을 생각해요', '나는 그것을 몰라요', '나는 그것을 좋아해요'],
              a: 0,
              why: 'think so = 그렇게 생각해요. 부정하면 ‘그렇게 생각하지 않아요’ 예요.'
            }
          ]
        }
      ]
    },

    /* ===== 12세 · 1 ===== */
    {
      id: 'en-u11', stage: 12, title: '이야기와 뉴스', icon: '📰', accent: 'mint',
      desc: '짧은 글을 읽어요',
      lessons: [
        {
          id: 'en-u11-l1', title: '짧은 이야기', icon: '📖',
          qs: [
            {
              type: 'choice',
              q: '“Mina was nervous, but she finished her speech” 에서 미나의 마음은?',
              options: ['긴장했지만 발표를 끝냈어요', '발표를 못 했어요', '긴장하지 않았어요', '발표를 시작하지 않았어요'],
              a: 0,
              why: 'nervous 는 ‘긴장한’, but 은 ‘그러지만’ 이에요.'
            },
            {
              type: 'choice',
              q: '“At first, Then, Finally” 는 무엇을 알려 줄까요?',
              options: ['이야기의 순서', '장소', '숫자', '날씨'],
              a: 0,
              why: '이야기가 어떤 순서로 일어났는지 알려 줘요.'
            },
            {
              type: 'build',
              q: '“그녀는 열심히 연습했고, 발표를 잘했어요” 를 영어로',
              answer: ['She', 'practiced', 'hard', 'and', 'did', 'well'],
              extra: ['but'],
              why: 'practiced hard = 열심히 연습했어요.'
            },
            {
              type: 'match',
              q: '이야기 순서 말 짝을 맞춰 보세요',
              pairs: [
                ['at first', '처음에는'],
                ['suddenly', '갑자기'],
                ['finally', '마침내'],
                ['however', '그러나']
              ],
              why: '이야기를 읽을 때 흐름을 잡아 주는 말이에요.'
            },
            {
              type: 'choice',
              q: '“The event was canceled because of the rain” 의 뜻은?',
              options: ['비 때문에 행사가 취소됐어요', '비가 와서 행사를 했어요', '행사는 비가 와도 해요', '비가 그치면 행사를 해요'],
              a: 0,
              why: 'canceled 는 ‘취소된’, because of ~ 는 ‘~ 때문에’ 예요.'
            }
          ]
        },
        {
          id: 'en-u11-l2', title: '뉴스 한 줄', icon: '🗞️',
          qs: [
            {
              type: 'choice',
              q: '“Scientists found a new kind of fish” 의 뜻은?',
              options: ['과학자들이 새로운 물고기를 발견했어요', '과학자들이 물고기를 먹었어요', '물고기가 새로 태어났어요', '과학자들이 물고기를 만들었어요'],
              a: 0,
              why: 'found 는 find 의 과거형으로 ‘발견했다’ 예요.'
            },
            {
              type: 'choice',
              q: '“This news is about the environment” 에서 environment 는?',
              options: ['환경', '경제', '운동', '우주'],
              a: 0,
              why: 'environment 는 ‘환경’ 이라는 뜻이에요.'
            },
            {
              type: 'build',
              q: '“많은 사람들이 환경을 지키려고 노력해요” 를 영어로',
              answer: ['Many', 'people', 'try', 'to', 'protect', 'the', 'environment'],
              extra: ['forget'],
              why: 'try to ~ = ~하려고 노력해요, protect 는 ‘지키다’ 예요.'
            },
            {
              type: 'match',
              q: '뉴스 단어 짝을 맞춰 보세요',
              pairs: [
                ['report', '보도하다'],
                ['protect', '보호하다'],
                ['increase', '늘어나다'],
                ['reduce', '줄이다']
              ],
              why: '뉴스에서 자주 만나는 동사들이에요.'
            },
            {
              type: 'choice',
              q: '“The number of birds increased this year” 를 가장 잘 설명한 것은?',
              options: ['올해 새가 늘었어요', '올해 새가 줄었어요', '작년에 새가 많았어요', '새는 늘지 않았어요'],
              a: 0,
              why: 'increase 는 ‘늘다’, the number of ~ 는 ‘~의 수’ 예요.'
            }
          ]
        }
      ]
    },

    /* ===== 12세 · 2 ===== */
    {
      id: 'en-u12', stage: 12, title: '생각을 잇는 말', icon: '🔗', accent: 'blue',
      desc: '문장과 문장을 이어요',
      lessons: [
        {
          id: 'en-u12-l1', title: '이어 주는 말', icon: '🔀',
          qs: [
            {
              type: 'choice',
              q: '“Although it was raining, we went outside” 의 뜻은?',
              options: ['비가 왔지만 우리는 밖에 나갔어요', '비가 와서 밖에 못 나갔어요', '비가 그치면 나갈 거예요', '비가 와도 집에 있어요'],
              a: 0,
              why: 'although = 비록 ~이지만, 이라는 뜻이에요.'
            },
            {
              type: 'choice',
              q: '“First ... Next ... Finally ...” 는 글에서 무엇을 해 줄까요?',
              options: ['순서를 알려 줘요', '감정을 숨겨요', '숫자를 세요', '장소를 바꿔요'],
              a: 0,
              why: '차례를 알려 주는 연결어예요.'
            },
            {
              type: 'build',
              q: '“비가 왔지만 우리는 즐거웠어요” 를 영어로',
              answer: ['Although', 'it', 'rained', 'we', 'had', 'fun'],
              extra: ['because'],
              why: 'have fun 은 ‘즐겁게 지내다’, 과거형은 had fun 이에요.'
            },
            {
              type: 'match',
              q: '연결어 짝을 맞춰 보세요',
              pairs: [
                ['however', '그러나'],
                ['therefore', '그러므로'],
                ['also', '또한'],
                ['instead', '대신에']
              ],
              why: '글에서 생각을 이어 줄 때 써요.'
            },
            {
              type: 'choice',
              q: '두 문장을 자연스럽게 잇는 말로 알맞은 것은?',
              options: ['I was tired, so I went to bed early.', 'I was tired, and I went to bed early so.', 'I tired so bed.', 'Because I was tired, so I went.'],
              a: 0,
              why: 'so 는 ‘그래서’ 로 앞뒤 인과를 이어 줘요.'
            }
          ]
        },
        {
          id: 'en-u12-l2', title: '문화와 마음', icon: '🌏',
          qs: [
            {
              type: 'choice',
              q: '“In Korea, people bow when they meet” 의 뜻은?',
              options: ['한국에서는 만날 때 고개를 숙여 인사해요', '한국에서는 만나면 악수만 해요', '한국에서는 인사를 안 해요', '한국에서는 만나면 뛰어요'],
              a: 0,
              why: 'bow 는 ‘고개를 숙이다’, when they meet 은 ‘만날 때’ 예요.'
            },
            {
              type: 'choice',
              q: '“It is polite to say thank you” 의 뜻은?',
              options: ['고맙다고 말하는 것은 예의예요', '고맙다고 말하면 안 돼요', '고맙다는 말은 어려워요', '고맙다고 말해도 몰라요'],
              a: 0,
              why: 'polite 는 ‘예의 바른’ 이라는 뜻이에요.'
            },
            {
              type: 'build',
              q: '“다른 문화를 이해하는 것은 중요해요” 를 영어로',
              answer: ['It', 'is', 'important', 'to', 'understand', 'other', 'cultures'],
              extra: ['boring'],
              why: 'It is important to ~ = ~하는 것이 중요해요.'
            },
            {
              type: 'match',
              q: '문화 말 짝을 맞춰 보세요',
              pairs: [
                ['polite', '예의 바른'],
                ['culture', '문화'],
                ['respect', '존중하다'],
                ['greeting', '인사']
              ],
              why: '다른 문화를 이야기할 때 쓰는 말들이에요.'
            },
            {
              type: 'choice',
              q: '“How do you feel about moving to a new school?” 에 알맞은 대답은?',
              options: ['I feel excited but a little worried.', 'I moved last year.', 'It is a school.', 'Yes, I do.'],
              a: 0,
              why: 'How do you feel about ~? 은 감정을 묻는 말이에요.'
            }
          ]
        }
      ]
    }
  ];

  /* ---------------- 일본어 : 새 유닛 ---------------- */
  var JA_UNITS = [

    /* ===== 7세 · 2 ===== */
    {
      id: 'ja-u5', stage: 7, title: 'ひらがなと かず', icon: '🔤', accent: 'mint',
      desc: '히라가나와 1~10',
      lessons: [
        {
          id: 'ja-u5-l1', title: 'ひらがな あ行', icon: '🅰️',
          qs: [
            {
              type: 'choice',
              q: '「あ」로 시작하는 단어는?',
              hint: 'あ행은 あ・い・う・え・お',
              options: ['あめ (비·사탕)', 'いぬ (개)', 'うみ (바다)', 'えき (역)'],
              a: 0,
              why: 'あ행은 あ・い・う・え・お 다섯 글자예요.'
            },
            {
              type: 'choice',
              q: '「いぬ」의 뜻은?',
              options: ['개', '고양이', '새', '물고기'],
              a: 0,
              why: 'いぬ = 개, ねこ = 고양이 예요.'
            },
            {
              type: 'build',
              q: '“이것은 개예요” 를 일본어로 만들어 보세요',
              answer: ['これ', 'は', 'いぬ', 'です'],
              extra: ['ねこ'],
              why: 'これは ~ です = 이것은 ~예요.'
            },
            {
              type: 'match',
              q: '짝을 맞춰 보세요',
              pairs: [
                ['あめ', '비'],
                ['いぬ', '개'],
                ['うみ', '바다'],
                ['えき', '역']
              ],
              why: 'あ행 글자로 시작하는 낱말들이에요.'
            },
            {
              type: 'choice',
              q: '「おかあさん」의 뜻은?',
              options: ['엄마', '아빠', '할머니', '언니'],
              a: 0,
              why: 'おかあさん 엄마, おとうさん 아빠 예요.'
            }
          ]
        },
        {
          id: 'ja-u5-l2', title: 'かず 1〜10', icon: '🔢',
          qs: [
            {
              type: 'choice',
              q: '「さん」은 숫자 몇일까요?',
              options: ['3', '1', '5', '8'],
              a: 0,
              why: 'いち・に・さん — 셋은 さん 이에요.'
            },
            {
              type: 'choice',
              q: '‘다섯’ 을 일본어로 하면?',
              options: ['ご', 'よん', 'なな', 'きゅう'],
              a: 0,
              why: 'よん 4, ご 5, なな 7, きゅう 9 예요.'
            },
            {
              type: 'build',
              q: '“사과가 세 개 있어요” 를 일본어로',
              answer: ['りんご', 'が', 'みっつ', 'あります'],
              extra: ['ふたつ'],
              why: 'みっつ = 세 개, あります = 있어요.'
            },
            {
              type: 'match',
              q: '숫자와 뜻을 맞춰 보세요',
              pairs: [
                ['いち', '1'],
                ['よん', '4'],
                ['なな', '7'],
                ['じゅう', '10']
              ],
              why: '하나부터 열까지 일본어로 세어 봐요.'
            },
            {
              type: 'choice',
              q: '「きょうは あついです」의 뜻은?',
              options: ['오늘은 더워요', '오늘은 추워요', '어제는 더웠어요', '내일은 시원해요'],
              a: 0,
              why: 'あつい 는 ‘덥다’, きょう 는 ‘오늘’ 이에요.'
            }
          ]
        }
      ]
    },

    /* ===== 8세 · 1 ===== */
    {
      id: 'ja-u6', stage: 8, title: 'がっこうと ようび', icon: '🏫', accent: 'blue',
      desc: '학교 물건과 요일·날씨',
      lessons: [
        {
          id: 'ja-u6-l1', title: 'がっこうの もの', icon: '✏️',
          qs: [
            {
              type: 'choice',
              q: '「これは わたしの えんぴつです」의 뜻은?',
              options: ['이것은 내 연필이에요', '이것은 내 가방이에요', '이것은 내 책이에요', '연필을 주세요'],
              a: 0,
              why: 'わたしの = 내, えんぴつ = 연필 이에요.'
            },
            {
              type: 'choice',
              q: '‘가위’ 를 일본어로 하면?',
              options: ['はさみ', 'かばん', 'つくえ', 'えんぴつ'],
              a: 0,
              why: 'はさみ 가위, かばん 가방, つくえ 책상이에요.'
            },
            {
              type: 'build',
              q: '“이것은 내 가방이에요” 를 일본어로',
              answer: ['これ', 'は', 'わたし', 'の', 'かばん', 'です'],
              extra: ['つくえ'],
              why: 'これは わたしの ~ です = 이것은 내 ~예요.'
            },
            {
              type: 'match',
              q: '학교 물건 짝을 맞춰 보세요',
              pairs: [
                ['えんぴつ', '연필'],
                ['けしゴム', '지우개'],
                ['ものさし', '자'],
                ['ノート', '공책']
              ],
              why: '책상 위 물건들을 일본어로 말해 봐요.'
            },
            {
              type: 'choice',
              q: '「ほんを ひらいて ください」의 뜻은?',
              options: ['책을 펴 주세요', '책을 닫아 주세요', '책을 사 주세요', '책이 어디예요?'],
              a: 0,
              why: 'ひらいて = 열어서, ください = 해 주세요.'
            }
          ]
        },
        {
          id: 'ja-u6-l2', title: 'ようびと てんき', icon: '🌤️',
          qs: [
            {
              type: 'choice',
              q: '「きょうは げつようびです」의 뜻은?',
              options: ['오늘은 월요일이에요', '오늘은 화요일이에요', '내일은 월요일이에요', '오늘은 일요일이에요'],
              a: 0,
              why: 'げつようび 는 월요일이에요.'
            },
            {
              type: 'choice',
              q: '‘수요일’ 을 일본어로 하면?',
              options: ['すいようび', 'かようび', 'もくようび', 'げつようび'],
              a: 0,
              why: 'か 화, すい 수, もく 목 요일이에요.'
            },
            {
              type: 'build',
              q: '“오늘은 맑아요” 를 일본어로',
              answer: ['きょう', 'は', 'はれ', 'です'],
              extra: ['あめ'],
              why: 'はれ = 맑음, あめ = 비 예요.'
            },
            {
              type: 'match',
              q: '날씨 짝을 맞춰 보세요',
              pairs: [
                ['はれ', '맑음'],
                ['あめ', '비'],
                ['ゆき', '눈'],
                ['かぜ', '바람']
              ],
              why: '날씨를 말할 때 쓰는 낱말들이에요.'
            },
            {
              type: 'choice',
              q: '비가 올 때 알맞은 말은?',
              options: ['かさを もって いきます', 'みずを のみます', 'ほんを よみます', 'あついですね'],
              a: 0,
              why: 'かさ 는 우산, もって いきます 는 ‘가지고 가요’ 예요.'
            }
          ]
        }
      ]
    },

    /* ===== 8세 · 2 ===== */
    {
      id: 'ja-u7', stage: 8, title: 'たべものと あそび', icon: '🍎', accent: 'peach',
      desc: '좋아하는 것을 말해요',
      lessons: [
        {
          id: 'ja-u7-l1', title: 'たべもの', icon: '🍕',
          qs: [
            {
              type: 'choice',
              q: '「ピザが すきです」의 뜻은?',
              options: ['피자를 좋아해요', '피자를 싫어해요', '피자를 먹어요', '피자가 맛있어요?'],
              a: 0,
              why: 'すきです 는 ‘좋아해요’ 예요.'
            },
            {
              type: 'choice',
              q: '‘나는 사과를 좋아하지 않아요’ 를 일본어로 하면?',
              options: ['りんごが すきじゃないです', 'りんごが すきです', 'りんごを たべますか', 'りんごは あかいです'],
              a: 0,
              why: 'すきじゃないです = 좋아하지 않아요.'
            },
            {
              type: 'build',
              q: '“나는 아이스크림을 좋아해요” 를 일본어로',
              answer: ['アイスクリーム', 'が', 'すき', 'です'],
              extra: ['パン'],
              why: '~が すきです = ~을 좋아해요.'
            },
            {
              type: 'match',
              q: '음식 짝을 맞춰 보세요',
              pairs: [
                ['ぎゅうにゅう', '우유'],
                ['パン', '빵'],
                ['ごはん', '밥'],
                ['ジュース', '주스']
              ],
              why: '식탁에서 자주 보는 음식들이에요.'
            },
            {
              type: 'choice',
              q: '친구에게 좋아하는지 물어보는 말은?',
              options: ['バナナが すきですか', 'バナナが すきです', 'バナナは きいろいです', 'はい、すきです'],
              a: 0,
              why: '~が すきですか = ~을 좋아해요?'
            }
          ]
        },
        {
          id: 'ja-u7-l2', title: 'あそび', icon: '⚽',
          qs: [
            {
              type: 'choice',
              q: '「ピアノが ひけます」의 뜻은?',
              options: ['피아노를 칠 수 있어요', '피아노를 좋아해요', '피아노를 사요', '피아노가 커요'],
              a: 0,
              why: 'ひけます 는 ひく(치다)의 ‘할 수 있어요’ 꼴이에요.'
            },
            {
              type: 'choice',
              q: '‘나는 축구를 할 수 있어요’ 를 일본어로 하면?',
              options: ['サッカーが できます', 'サッカーが すきです', 'サッカーを しますか', 'サッカーは たのしいです'],
              a: 0,
              why: 'できます = 할 수 있어요.'
            },
            {
              type: 'build',
              q: '“같이 놀자” 를 일본어로',
              answer: ['いっしょに', 'あそぼう'],
              extra: ['べんきょう'],
              why: 'あそぼう 는 ‘놀자’ 라는 뜻이에요.'
            },
            {
              type: 'match',
              q: '놀이 동작 짝을 맞춰 보세요',
              pairs: [
                ['うたう', '노래하다'],
                ['おどる', '춤추다'],
                ['かく', '그리다'],
                ['およぐ', '수영하다']
              ],
              why: '취미를 말할 때 쓰는 동사들이에요.'
            },
            {
              type: 'choice',
              q: '「およげますか」에 알맞은 대답은?',
              options: ['はい、およげます', 'はい、すきです', 'いいえ、およぎます', 'はい、およぎました'],
              a: 0,
              why: '~できますか 로 물으면 ~できます 로 답해요.'
            }
          ]
        }
      ]
    },

    /* ===== 9세 · 2 ===== */
    {
      id: 'ja-u8', stage: 9, title: 'じかんと みち', icon: '⏰', accent: 'mint',
      desc: '몇 시예요? 어디에 있어요?',
      lessons: [
        {
          id: 'ja-u8-l1', title: 'じかん', icon: '🕘',
          qs: [
            {
              type: 'choice',
              q: '「しちじはんです」는 몇 시일까요?',
              options: ['7시 30분', '6시 반', '7시', '3시 7분'],
              a: 0,
              why: 'しちじ 7시, はん 30분이에요.'
            },
            {
              type: 'choice',
              q: '‘지금 몇 시예요?’ 를 일본어로 하면?',
              options: ['いま なんじですか', 'なんさいですか', 'どこですか', 'なにが すきですか'],
              a: 0,
              why: 'いま 지금, なんじ 몇 시 예요.'
            },
            {
              type: 'build',
              q: '“나는 아홉 시에 자요” 를 일본어로',
              answer: ['わたし', 'は', 'くじ', 'に', 'ねます'],
              extra: ['おきます'],
              why: 'くじ 9시, に 는 시간 뒤에 붙는 조사예요.'
            },
            {
              type: 'match',
              q: '하루 때 짝을 맞춰 보세요',
              pairs: [
                ['あさ', '아침'],
                ['ひる', '낮'],
                ['ゆうがた', '저녁때'],
                ['よる', '밤']
              ],
              why: '하루를 나눠 말하는 낱말들이에요.'
            },
            {
              type: 'choice',
              q: '「いま しゅくだいを して います」의 뜻은?',
              options: ['지금 숙제를 하고 있어요', '숙제를 했어요', '숙제를 좋아해요', '숙제가 없어요'],
              a: 0,
              why: 'して います = 지금 ~하고 있어요.'
            }
          ]
        },
        {
          id: 'ja-u8-l2', title: 'みち', icon: '🗺️',
          qs: [
            {
              type: 'choice',
              q: '「としょかんは どこですか」의 뜻은?',
              options: ['도서관이 어디예요?', '도서관이 커요?', '도서관에 가요', '도서관이 좋아요'],
              a: 0,
              why: 'どこですか = 어디예요?'
            },
            {
              type: 'choice',
              q: '‘왼쪽으로 도세요’ 를 일본어로 하면?',
              options: ['ひだりに まがって ください', 'みぎに まがって ください', 'まっすぐ いって ください', 'ここで とまって ください'],
              a: 0,
              why: 'ひだり 왼쪽, みぎ 오른쪽이에요.'
            },
            {
              type: 'build',
              q: '“공원은 학교 옆에 있어요” 를 일본어로',
              answer: ['こうえん', 'は', 'がっこう', 'の', 'となり', 'です'],
              extra: ['まえ'],
              why: 'となり = 옆, まえ = 앞 이에요.'
            },
            {
              type: 'match',
              q: '위치 말 짝을 맞춰 보세요',
              pairs: [
                ['となり', '옆'],
                ['うしろ', '뒤'],
                ['まえ', '앞'],
                ['あいだ', '사이']
              ],
              why: '길을 알려 줄 때 꼭 쓰는 말들이에요.'
            },
            {
              type: 'choice',
              q: '「きのう どうぶつえんに いきました」는 언제 간 걸까요?',
              options: ['어제', '오늘', '내일', '지난주'],
              a: 0,
              why: 'きのう 는 ‘어제’, いきました 는 ‘갔어요’ 예요.'
            }
          ]
        }
      ]
    },

    /* ===== 10세 · 2 ===== */
    {
      id: 'ja-u9', stage: 10, title: 'くらべる・りゆう', icon: '⚖️', accent: 'blue',
      desc: '비교하고 이유를 말해요',
      lessons: [
        {
          id: 'ja-u9-l1', title: 'くらべる', icon: '🐘',
          qs: [
            {
              type: 'choice',
              q: '「ぞうは ねこより おおきいです」의 뜻은?',
              options: ['코끼리는 고양이보다 커요', '코끼리는 고양이만큼 커요', '고양이가 코끼리보다 커요', '코끼리는 고양이를 좋아해요'],
              a: 0,
              why: 'A は B より ~ = A가 B보다 ~ 해요.'
            },
            {
              type: 'choice',
              q: '‘이 책이 저 책보다 재미있어요’ 를 일본어로 하면?',
              options: ['この ほんは あの ほんより おもしろいです', 'この ほんは おもしろいです', 'あの ほんが すきです', 'この ほんは あの ほんですか'],
              a: 0,
              why: '~より おもしろいです = ~보다 재미있어요.'
            },
            {
              type: 'build',
              q: '“겨울은 여름보다 추워요” 를 일본어로',
              answer: ['ふゆ', 'は', 'なつ', 'より', 'さむい', 'です'],
              extra: ['あつい'],
              why: 'さむい 추워요, あつい 더워요 예요.'
            },
            {
              type: 'match',
              q: '형용사 짝을 맞춰 보세요',
              pairs: [
                ['おおきい', '큰'],
                ['はやい', '빠른'],
                ['たかい', '높은·비싼'],
                ['おもい', '무거운']
              ],
              why: '반대말도 함께 익혀 봐요: ちいさい・おそい.'
            },
            {
              type: 'choice',
              q: '가장 좋아하는 것을 말할 때 알맞은 문장은?',
              options: ['いちばん すきな きせつは はるです', 'はるが いちばん すきですか', 'すき はる です', 'はるは すき いちばん'],
              a: 0,
              why: 'いちばん すきな ~ は ... = 가장 좋아하는 ~은 ...'
            }
          ]
        },
        {
          id: 'ja-u9-l2', title: 'りゆう', icon: '❓',
          qs: [
            {
              type: 'choice',
              q: '「たんじょうびだから うれしいです」의 뜻은?',
              options: ['생일이라서 기뻐요', '기뻐서 생일이에요', '생일이 언제예요?', '생일 파티를 해요'],
              a: 0,
              why: '~だから = ~이기 때문에, うれしい = 기뻐요.'
            },
            {
              type: 'choice',
              q: '이유를 물을 때 쓰는 말은?',
              options: ['どうして', 'いつ', 'だれ', 'いくつ'],
              a: 0,
              why: 'どうして 는 ‘왜’, いつ 는 ‘언제’ 예요.'
            },
            {
              type: 'build',
              q: '“나는 배가 고파서 밥을 먹어요” 를 일본어로',
              answer: ['おなか', 'が', 'すいた', 'から', 'ごはん', 'を', 'たべます'],
              extra: ['ねむい'],
              why: '~から = ~해서, 배고픔은 おなかが すいた 예요.'
            },
            {
              type: 'match',
              q: '이어 주는 말 짝을 맞춰 보세요',
              pairs: [
                ['だから', '그래서'],
                ['しかし', '그러나'],
                ['そして', '그리고'],
                ['でも', '그렇지만']
              ],
              why: '문장과 문장을 이어 줄 때 써요.'
            },
            {
              type: 'choice',
              q: '「どうして ふゆが すきですか」에 알맞은 대답은?',
              options: ['ゆきだるまが つくれるからです', 'はい、すきです', 'ふゆは きせつです', 'わたしは ふゆです'],
              a: 0,
              why: 'どうして 로 물으면 ~からです 로 이유를 말해요.'
            }
          ]
        }
      ]
    },

    /* ===== 11세 · 2 ===== */
    {
      id: 'ja-u10', stage: 11, title: 'けいけんと いけん', icon: '💭', accent: 'peach',
      desc: '해 본 일, 내 생각',
      lessons: [
        {
          id: 'ja-u10-l1', title: 'けいけん', icon: '🎠',
          qs: [
            {
              type: 'choice',
              q: '「チェジュに いった ことが あります」의 뜻은?',
              options: ['제주에 가 본 적이 있어요', '지금 제주에 있어요', '제주에 갈 거예요', '제주를 좋아해요'],
              a: 0,
              why: '~た ことが あります = ~한 적이 있어요.'
            },
            {
              type: 'choice',
              q: '경험을 물을 때 알맞은 말은?',
              options: ['たべた ことが ありますか', 'たべますか', 'たべましたか', 'たべたいですか'],
              a: 0,
              why: '~た ことが ありますか = ~해 본 적 있어요?'
            },
            {
              type: 'build',
              q: '“나는 그 영화를 아직 못 봤어요” 를 일본어로',
              answer: ['その', 'えいが', 'は', 'まだ', 'みて', 'いません'],
              extra: ['もう'],
              why: 'まだ ~て いません = 아직 ~하지 않았어요.'
            },
            {
              type: 'match',
              q: '경험 말 짝을 맞춰 보세요',
              pairs: [
                ['もう', '이미'],
                ['まだ', '아직'],
                ['たことが ある', '~한 적이 있다'],
                ['たことが ない', '~한 적이 없다']
              ],
              why: '지금까지의 경험을 말할 때 써요.'
            },
            {
              type: 'choice',
              q: '「ケーキを つくるのは はじめてです」의 뜻은?',
              options: ['케이크를 만드는 게 처음이에요', '케이크를 자주 만들어요', '케이크를 만들고 싶어요', '케이크가 맛없어요'],
              a: 0,
              why: 'はじめて = 처음, ~のは = ~하는 것은.'
            }
          ]
        },
        {
          id: 'ja-u10-l2', title: 'いけん', icon: '💬',
          qs: [
            {
              type: 'choice',
              q: '「わたしの いけんでは、あるいた ほうが いいです」의 뜻은?',
              options: ['내 생각에는 걸어가는 게 좋아요', '나는 걷기 싫어요', '우리는 걸었어요', '내가 걸을까요?'],
              a: 0,
              why: 'いけん = 의견, ~ほうが いい = ~하는 편이 좋아요.'
            },
            {
              type: 'choice',
              q: '의견을 묻는 말은?',
              options: ['どう おもいますか', 'なんじですか', 'どこに すんで いますか', 'いくつですか'],
              a: 0,
              why: 'どう おもいますか = 어떻게 생각해요?'
            },
            {
              type: 'build',
              q: '“나는 그 계획에 동의해요” 를 일본어로',
              answer: ['その', 'けいかく', 'に', 'さんせい', 'です'],
              extra: ['はんたい'],
              why: 'さんせい = 찬성, はんたい = 반대 예요.'
            },
            {
              type: 'match',
              q: '생각 말 짝을 맞춰 보세요',
              pairs: [
                ['さんせい', '찬성'],
                ['はんたい', '반대'],
                ['たぶん', '아마도'],
                ['もちろん', '물론']
              ],
              why: '의견을 말할 때 자주 쓰는 말들이에요.'
            },
            {
              type: 'choice',
              q: '「そう おもいません」의 뜻은?',
              options: ['그렇게 생각하지 않아요', '그것을 생각해요', '그것을 몰라요', '그것을 좋아해요'],
              a: 0,
              why: 'そう おもいます = 그렇게 생각해요. 부정하면 おもいません.'
            }
          ]
        }
      ]
    },

    /* ===== 12세 · 1 ===== */
    {
      id: 'ja-u11', stage: 12, title: 'おはなしと ニュース', icon: '📰', accent: 'mint',
      desc: '짧은 글을 읽어요',
      lessons: [
        {
          id: 'ja-u11-l1', title: 'みじかい おはなし', icon: '📖',
          qs: [
            {
              type: 'choice',
              q: '「ミナさんは きんちょうしましたが、スピーチを おえました」에서 미나의 마음은?',
              options: ['긴장했지만 발표를 끝냈어요', '발표를 못 했어요', '긴장하지 않았어요', '발표를 시작하지 않았어요'],
              a: 0,
              why: 'きんちょう = 긴장, ~が = ~이지만, おえました = 끝냈어요.'
            },
            {
              type: 'choice',
              q: '「さいしょに・つぎに・さいごに」는 무엇을 알려 줄까요?',
              options: ['이야기의 순서', '장소', '숫자', '날씨'],
              a: 0,
              why: '이야기가 어떤 차례로 일어났는지 알려 줘요.'
            },
            {
              type: 'build',
              q: '“용기를 내어 말했어요” 를 일본어로',
              answer: ['ゆうき', 'を', 'だして', 'はなしました'],
              extra: ['ないて'],
              why: 'ゆうきを だす = 용기를 내다, はなしました = 말했어요.'
            },
            {
              type: 'match',
              q: '이야기 순서 말 짝을 맞춰 보세요',
              pairs: [
                ['さいしょに', '처음에'],
                ['きゅうに', '갑자기'],
                ['とうとう', '마침내'],
                ['ところが', '그런데']
              ],
              why: '이야기를 읽을 때 흐름을 잡아 주는 말이에요.'
            },
            {
              type: 'choice',
              q: '「あめで イベントが ちゅうしに なりました」의 뜻은?',
              options: ['비 때문에 행사가 취소됐어요', '비가 와서 행사를 했어요', '행사는 비가 와도 해요', '비가 그치면 행사를 해요'],
              a: 0,
              why: 'ちゅうし = 취소, ~で = ~때문에 예요.'
            }
          ]
        },
        {
          id: 'ja-u11-l2', title: 'ニュース', icon: '🗞️',
          qs: [
            {
              type: 'choice',
              q: '「かがくしゃが あたらしい さかなを みつけました」의 뜻은?',
              options: ['과학자들이 새로운 물고기를 발견했어요', '과학자들이 물고기를 먹었어요', '물고기가 새로 태어났어요', '과학자들이 물고기를 만들었어요'],
              a: 0,
              why: 'みつけました 는 ‘발견했어요’ 예요.'
            },
            {
              type: 'choice',
              q: '「かんきょう」의 뜻은?',
              options: ['환경', '경제', '운동', '우주'],
              a: 0,
              why: 'かんきょう 는 ‘환경’ 이라는 뜻이에요.'
            },
            {
              type: 'build',
              q: '“모두 환경을 지키고 싶어해요” 를 일본어로',
              answer: ['みんな', 'かんきょう', 'を', 'まもりたい', 'です'],
              extra: ['わすれたい'],
              why: 'まもる = 지키다, ~たい = ~하고 싶다.'
            },
            {
              type: 'match',
              q: '뉴스 단어 짝을 맞춰 보세요',
              pairs: [
                ['ほうどう', '보도'],
                ['まもる', '지키다'],
                ['ふえる', '늘다'],
                ['へる', '줄다']
              ],
              why: '뉴스에서 자주 만나는 낱말들이에요.'
            },
            {
              type: 'choice',
              q: '「ことしは とりが ふえました」를 가장 잘 설명한 것은?',
              options: ['올해 새가 늘었어요', '올해 새가 줄었어요', '작년에 새가 많았어요', '새는 늘지 않았어요'],
              a: 0,
              why: 'ふえました 는 ‘늘었어요’, へりました 는 ‘줄었어요’ 예요.'
            }
          ]
        }
      ]
    },

    /* ===== 12세 · 2 ===== */
    {
      id: 'ja-u12', stage: 12, title: 'つなぐ ことば', icon: '🔗', accent: 'blue',
      desc: '문장과 문장을 이어요',
      lessons: [
        {
          id: 'ja-u12-l1', title: 'つなぐ ことば', icon: '🔀',
          qs: [
            {
              type: 'choice',
              q: '「あめでしたが、そとに でかけました」의 뜻은?',
              options: ['비가 왔지만 밖에 나갔어요', '비가 와서 못 나갔어요', '비가 그치면 나갈 거예요', '비가 와도 집에 있어요'],
              a: 0,
              why: '~でしたが = ~이었지만, でかけました = 외출했어요.'
            },
            {
              type: 'choice',
              q: '「まず・つぎに・さいごに」는 글에서 무엇을 해 줄까요?',
              options: ['순서를 알려 줘요', '감정을 숨겨요', '숫자를 세요', '장소를 바꿔요'],
              a: 0,
              why: '차례를 알려 주는 연결어예요.'
            },
            {
              type: 'build',
              q: '“비가 왔지만 우리는 즐거웠어요” 를 일본어로',
              answer: ['あめ', 'でした', 'が', 'たのしかった', 'です'],
              extra: ['から'],
              why: 'たのしい → たのしかった (과거형) 예요.'
            },
            {
              type: 'match',
              q: '연결어 짝을 맞춰 보세요',
              pairs: [
                ['しかし', '그러나'],
                ['だから', '그러므로'],
                ['また', '또한'],
                ['かわりに', '대신에']
              ],
              why: '글에서 생각을 이어 줄 때 써요.'
            },
            {
              type: 'choice',
              q: '두 문장을 자연스럽게 잇는 말로 알맞은 것은?',
              options: ['つかれたので、はやく ねました', 'つかれた、そして ねました ので', 'つかれた から だから', 'ねました つかれた'],
              a: 0,
              why: '~ので = ~해서, 앞뒤 이유와 결과를 이어 줘요.'
            }
          ]
        },
        {
          id: 'ja-u12-l2', title: 'ぶんかと こころ', icon: '🌏',
          qs: [
            {
              type: 'choice',
              q: '「にほんでは、あうときに おじぎを します」의 뜻은?',
              options: ['일본에서는 만날 때 고개를 숙여 인사해요', '일본에서는 만나면 악수만 해요', '일본에서는 인사를 안 해요', '일본에서는 만나면 뛰어요'],
              a: 0,
              why: 'おじぎ = 고개 숙여 인사하기, あうとき = 만날 때.'
            },
            {
              type: 'choice',
              q: '「ありがとうと いうのは ていねいです」의 뜻은?',
              options: ['고맙다고 말하는 것은 예의 바른 거예요', '고맙다고 말하면 안 돼요', '고맙다는 말은 어려워요', '고맙다고 말해도 몰라요'],
              a: 0,
              why: 'ていねい 는 ‘예의 바른·정중한’ 이라는 뜻이에요.'
            },
            {
              type: 'build',
              q: '“문화를 이해하는 것이 중요해요” 를 일본어로',
              answer: ['ぶんか', 'を', 'りかいする', 'こと', 'が', 'たいせつ', 'です'],
              extra: ['わすれる'],
              why: 'りかいする = 이해하다, たいせつ = 중요해요.'
            },
            {
              type: 'match',
              q: '문화 말 짝을 맞춰 보세요',
              pairs: [
                ['ていねい', '예의 바른'],
                ['ぶんか', '문화'],
                ['そんけい', '존중'],
                ['あいさつ', '인사']
              ],
              why: '다른 문화를 이야기할 때 쓰는 말들이에요.'
            },
            {
              type: 'choice',
              q: '「あたらしい がっこうに いくのは どうですか」에 알맞은 대답은?',
              options: ['たのしみですが、すこし しんぱいです', 'がっこうに いきました', 'がっこうは たてものです', 'はい、いきます'],
              a: 0,
              why: 'どうですか 는 감정을 묻는 말이에요.'
            }
          ]
        }
      ]
    }
  ];

  /* 기존 유닛이 어느 단계에 들어가는지 + 화면에 보이는 순서 */
  window.STAGE_DATA = {
    en: {
      stages: EN_STAGES,
      units: EN_UNITS,
      stageMap: { 'en-u1': 7, 'en-u3': 9, 'en-u2': 10, 'en-u4': 11 },
      order: ['en-u1', 'en-u5', 'en-u6', 'en-u7', 'en-u3', 'en-u8', 'en-u2', 'en-u9', 'en-u4', 'en-u10', 'en-u11', 'en-u12']
    },
    ja: {
      stages: JA_STAGES,
      units: JA_UNITS,
      stageMap: { 'ja-u1': 7, 'ja-u3': 9, 'ja-u2': 10, 'ja-u4': 11 },
      order: ['ja-u1', 'ja-u5', 'ja-u6', 'ja-u7', 'ja-u3', 'ja-u8', 'ja-u2', 'ja-u9', 'ja-u4', 'ja-u10', 'ja-u11', 'ja-u12']
    }
  };
})();
