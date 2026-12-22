# CAN-03-04 — Reference traceability

Rules v1.0 / reference v1.0 (GR-001–113). Every reference ID is linked to passing executable test groups below. Grouped headings are not 113 independent test cases; some rule checks are direct helpers (e.g. rank/threshold/pattern), others full command transitions. This is traceability, not exhaustive state-space or code coverage. Fixture variants and seeded simulation provide additional checks. Review all links alongside the test assertions.

| GR | Reference scenario | Passing test group(s) |
|---|---|---|
| GR-001 | Създаване на тесте | [can-03-01.test.js:26](../../tests/engine/can-03-01.test.js#L26) |
| GR-002 | Cut: A срещу JOKER, K, 10 | [can-03-01.test.js:100](../../tests/engine/can-03-01.test.js#L100) |
| GR-003 | Cut: P1/P3 равни най-високи A | [can-03-01.test.js:113](../../tests/engine/can-03-01.test.js#L113) |
| GR-004 | Първият играч взема k=0,1,2,3 от долните 3 | [can-03-01.test.js:140](../../tests/engine/can-03-01.test.js#L140) |
| GR-005 | Играч има red 3 при setup; заместителят е red 3, следващият 8 | [can-03-01.test.js:177](../../tests/engine/can-03-01.test.js#L177) |
| GR-006 | Първата карта на купа е red 3 | [can-03-01.test.js:199](../../tests/engine/can-03-01.test.js#L199), [can-03-02.test.js:188](../../tests/engine/can-03-02.test.js#L188) |
| GR-007 | След край на раздаване | [can-03-01.test.js:209](../../tests/engine/can-03-01.test.js#L209), [can-03-03.test.js:236](../../tests/engine/can-03-03.test.js#L236) |
| GR-008 | DRAW от stock, после TAKE | [can-03-02.test.js:66](../../tests/engine/can-03-02.test.js#L66) |
| GR-009 | TAKE, после DRAW от stock | [can-03-02.test.js:76](../../tests/engine/can-03-02.test.js#L76) |
| GR-010 | DRAW, нов meld, discard | [can-03-02.test.js:90](../../tests/engine/can-03-02.test.js#L90), [can-03-03.test.js:249](../../tests/engine/can-03-03.test.js#L249) |
| GR-011 | Discard преди DRAW | [can-03-02.test.js:90](../../tests/engine/can-03-02.test.js#L90) |
| GR-012 | Чужда команда извън ход | [can-03-02.test.js:102](../../tests/engine/can-03-02.test.js#L102) |
| GR-013 | DRAW red 3, замяна red 3, замяна 7 | [can-03-02.test.js:109](../../tests/engine/can-03-02.test.js#L109) |
| GR-014 | Discard собствена red 3 от маса при непразна ръка, различна от точно четирите black 3 | [can-03-02.test.js:119](../../tests/engine/can-03-02.test.js#L119) |
| GR-015 | Опит за discard red 3 на партньора | [can-03-02.test.js:119](../../tests/engine/can-03-02.test.js#L119) |
| GR-016 | Undo след незадължителни сваляния | [can-03-03.test.js:249](../../tests/engine/can-03-03.test.js#L249) |
| GR-017 | Повторен physical ID в същата команда | [can-03-02.test.js:131](../../tests/engine/can-03-02.test.js#L131), [can-03-04.test.js:248](../../tests/engine/can-03-04.test.js#L248) |
| GR-018 | 3 natural K с различна боя | [can-03-03.test.js:50](../../tests/engine/can-03-03.test.js#L50) |
| GR-019 | 2 K / K,Q,K / 3,3,3 | [can-03-03.test.js:50](../../tests/engine/can-03-03.test.js#L50) |
| GR-020 | 7 natural A, после осмо A | [can-03-03.test.js:50](../../tests/engine/can-03-03.test.js#L50), [can-03-03.test.js:249](../../tests/engine/can-03-03.test.js#L249) |
| GR-021 | 4♥ 5♥ 6♥ | [can-03-03.test.js:50](../../tests/engine/can-03-03.test.js#L50) |
| GR-022 | A♠ K♠ Q♠ | [can-03-03.test.js:50](../../tests/engine/can-03-03.test.js#L50) |
| GR-023 | 9♥ 10♥ J♥ / 10♥ J♥ Q♥ / 6♥ 5♥ 4♥ | [can-03-03.test.js:50](../../tests/engine/can-03-03.test.js#L50) |
| GR-024 | J♥ 10♥ 9♥ | [can-03-03.test.js:50](../../tests/engine/can-03-03.test.js#L50) |
| GR-025 | 4♥ 5♦ 6♥ / 4♥ 6♥ 7♥ | [can-03-03.test.js:50](../../tests/engine/can-03-03.test.js#L50) |
| GR-026 | 4♥ 5♥ 6♥ + 7♥ | [can-03-03.test.js:50](../../tests/engine/can-03-03.test.js#L50), [can-03-03.test.js:249](../../tests/engine/can-03-03.test.js#L249) |
| GR-027 | 5♥ 6♥ 7♥ + 4♥ при обичаен PLAY | [can-03-03.test.js:50](../../tests/engine/can-03-03.test.js#L50), [can-03-03.test.js:249](../../tests/engine/can-03-03.test.js#L249) |
| GR-028 | 5♥ 6♥ 7♥ 8♥ 9♥ 10♥ J♥ | [can-03-03.test.js:50](../../tests/engine/can-03-03.test.js#L50), [can-03-04.test.js:51](../../tests/engine/can-03-04.test.js#L51) |
| GR-029 | 4♥ 5♥ W 7♥ | [can-03-03.test.js:50](../../tests/engine/can-03-03.test.js#L50) |
| GR-030 | 6,6,W | [can-03-03.test.js:64](../../tests/engine/can-03-03.test.js#L64) |
| GR-031 | NNNWNNW (валидни rank/suit) | [can-03-03.test.js:64](../../tests/engine/can-03-03.test.js#L64), [can-03-04.test.js:51](../../tests/engine/can-03-04.test.js#L51) |
| GR-032 | NNNWNWN | [can-03-03.test.js:64](../../tests/engine/can-03-03.test.js#L64) |
| GR-033 | NNNNWWW | [can-03-03.test.js:64](../../tests/engine/can-03-03.test.js#L64), [can-03-04.test.js:51](../../tests/engine/can-03-04.test.js#L51) |
| GR-034 | NNNWWWN / NWNNNNN / WNNNNNN | [can-03-03.test.js:64](../../tests/engine/can-03-03.test.js#L64) |
| GR-035 | NNW валидиран като първи meld | [can-03-03.test.js:64](../../tests/engine/can-03-03.test.js#L64) |
| GR-036 | 2, JOKER, 2 | [can-03-03.test.js:80](../../tests/engine/can-03-03.test.js#L80) |
| GR-037 | 4 JOKER + 3 TWO | [can-03-03.test.js:80](../../tests/engine/can-03-03.test.js#L80), [can-03-04.test.js:51](../../tests/engine/can-03-04.test.js#L51) |
| GR-038 | 3 JOKER + 4 TWO | [can-03-03.test.js:80](../../tests/engine/can-03-03.test.js#L80), [can-03-04.test.js:51](../../tests/engine/can-03-04.test.js#L51) |
| GR-039 | Wild-only canasta + произволна карта | [can-03-03.test.js:80](../../tests/engine/can-03-03.test.js#L80), [can-03-04.test.js:262](../../tests/engine/can-03-04.test.js#L262) |
| GR-040 | Pure/mixed canasta + W | [can-03-03.test.js:80](../../tests/engine/can-03-03.test.js#L80), [can-03-03.test.js:249](../../tests/engine/can-03-03.test.js#L249), [can-03-04.test.js:262](../../tests/engine/can-03-04.test.js#L262) |
| GR-041 | Run канаста + следваща natural от същата боя, ако има допустим ранг | [can-03-03.test.js:80](../../tests/engine/can-03-03.test.js#L80), [can-03-03.test.js:249](../../tests/engine/can-03-03.test.js#L249), [can-03-04.test.js:262](../../tests/engine/can-03-04.test.js#L262) |
| GR-042 | 7-card N/W шаблони, всички 128 bit patterns (от тях 127 съдържат W) | [can-03-03.test.js:64](../../tests/engine/can-03-03.test.js#L64) |
| GR-043 | Общи точки −100,2495,2499,2500,4999,5000,7499,7500,10000 | [can-03-03.test.js:94](../../tests/engine/can-03-03.test.js#L94) |
| GR-044 | Праг 60; 3 A като първи meld | [can-03-03.test.js:94](../../tests/engine/can-03-03.test.js#L94) |
| GR-045 | Праг 60; 5,5,5 + Q♥ J♥ 2 | [can-03-03.test.js:104](../../tests/engine/can-03-03.test.js#L104) |
| GR-046 | Праг 150; 6,6,6 + A,A,A + 7♥,8♥,9♥ + 2,2,2 | [can-03-03.test.js:114](../../tests/engine/can-03-03.test.js#L114), [can-03-04.test.js:89](../../tests/engine/can-03-04.test.js#L89) |
| GR-047 | Първи meld 6,6,2; последващ A,A,A | [can-03-03.test.js:104](../../tests/engine/can-03-03.test.js#L104) |
| GR-048 | Първи meld 3 двойки, след това 6,6,W | [can-03-03.test.js:114](../../tests/engine/can-03-03.test.js#L114), [can-03-04.test.js:89](../../tests/engine/can-03-04.test.js#L89) |
| GR-049 | Праг 150; директно 7 natural седмици | [can-03-03.test.js:124](../../tests/engine/can-03-03.test.js#L124), [can-03-04.test.js:89](../../tests/engine/can-03-04.test.js#L89), [can-03-04.test.js:234](../../tests/engine/can-03-04.test.js#L234) |
| GR-050 | Праг 150; 3 седмици, после добавени 4 в същия ход | [can-03-03.test.js:124](../../tests/engine/can-03-03.test.js#L124), [can-03-04.test.js:234](../../tests/engine/can-03-04.test.js#L234) |
| GR-051 | Праг 60; непокрит package; Undo и нормален discard | [can-03-03.test.js:104](../../tests/engine/can-03-03.test.js#L104), [can-03-04.test.js:74](../../tests/engine/can-03-04.test.js#L74) |
| GR-052 | Затворен отбор DRAW, без meld, discard | [can-03-03.test.js:94](../../tests/engine/can-03-03.test.js#L94) |
| GR-053 | Сваляне на всички карти без възможен discard (няма собствена red 3) | [can-03-03.test.js:124](../../tests/engine/can-03-03.test.js#L124), [can-03-04.test.js:74](../../tests/engine/can-03-04.test.js#L74) |
| GR-054 | Top K♥, K♣ K♠ в ръка | [can-03-02.test.js:76](../../tests/engine/can-03-02.test.js#L76) |
| GR-055 | Top K♥, K♣+JOKER | [can-03-02.test.js:138](../../tests/engine/can-03-02.test.js#L138) |
| GR-056 | Top K♥, един K в ръка и съществуващ set K | [can-03-02.test.js:138](../../tests/engine/can-03-02.test.js#L138) |
| GR-057 | Top 7♥ и 5♥6♥ | [can-03-02.test.js:148](../../tests/engine/can-03-02.test.js#L148) |
| GR-058 | Top 5♥ и 6♥7♥ | [can-03-02.test.js:148](../../tests/engine/can-03-02.test.js#L148) |
| GR-059 | Top 6♥ и 5♥7♥ | [can-03-02.test.js:158](../../tests/engine/can-03-02.test.js#L158) |
| GR-060 | Top 7♥ и 5♦6♥ или 5♥W | [can-03-02.test.js:158](../../tests/engine/can-03-02.test.js#L158) |
| GR-061 | Top JOKER, ръка 2,2,JOKER,JOKER,2 | [can-03-02.test.js:174](../../tests/engine/can-03-02.test.js#L174) |
| GR-062 | Top 2, само 4 W в ръка | [can-03-02.test.js:174](../../tests/engine/can-03-02.test.js#L174) |
| GR-063 | Top natural, само 5 W | [can-03-02.test.js:138](../../tests/engine/can-03-02.test.js#L138) |
| GR-064 | Куп с точно 1 карта, дори при валиден set ключ | [can-03-02.test.js:183](../../tests/engine/can-03-02.test.js#L183) |
| GR-065 | Top черна тройка, валиден key иначе | [can-03-02.test.js:194](../../tests/engine/can-03-02.test.js#L194), [can-03-02.test.js:201](../../tests/engine/can-03-02.test.js#L201) |
| GR-066 | P1 discard red 3; P2/P3/P4 имат валидни ключове към нов top | [can-03-02.test.js:210](../../tests/engine/can-03-02.test.js#L210) |
| GR-067 | P1 discard red 3; P4 discard red 3 | [can-03-02.test.js:228](../../tests/engine/can-03-02.test.js#L228) |
| GR-068 | Red 3 в купа под валиден top, блокерът е изтекъл | [can-03-02.test.js:239](../../tests/engine/can-03-02.test.js#L239) |
| GR-069 | Top 7♥, key 8♥9♥, 6♥ в ръката преди TAKE | [can-03-03.test.js:163](../../tests/engine/can-03-03.test.js#L163) |
| GR-070 | Top 7♥, key 8♥9♥, 5♥6♥ в купа | [can-03-03.test.js:163](../../tests/engine/can-03-03.test.js#L163), [can-03-03.test.js:270](../../tests/engine/can-03-03.test.js#L270) |
| GR-071 | Top 7♥, 5♥6♥8♥9♥ в ръката преди TAKE | [can-03-03.test.js:163](../../tests/engine/can-03-03.test.js#L163) |
| GR-072 | Top Q♠, key J♠10♠, A♠K♠ в купа | [can-03-03.test.js:180](../../tests/engine/can-03-03.test.js#L180) |
| GR-073 | Подпъхване с W, различна боя, пропуск или следващ ход | [can-03-03.test.js:163](../../tests/engine/can-03-03.test.js#L163), [can-03-04.test.js:107](../../tests/engine/can-03-04.test.js#L107) |
| GR-074 | CLOSED праг 60, opening AAA от ръка, key K♣K♠ за top K♥ | [can-03-03.test.js:136](../../tests/engine/can-03-03.test.js#L136), [can-03-04.test.js:131](../../tests/engine/can-03-04.test.js#L131) |
| GR-075 | CLOSED, opening 5,5,5 (15), валиден K ключ, куп с много точки | [can-03-03.test.js:136](../../tests/engine/can-03-03.test.js#L136), [can-03-04.test.js:131](../../tests/engine/can-03-04.test.js#L131) |
| GR-076 | CLOSED, една физическа карта едновременно в package и key | [can-03-03.test.js:136](../../tests/engine/can-03-03.test.js#L136), [can-03-04.test.js:131](../../tests/engine/can-03-04.test.js#L131) |
| GR-077 | OPEN, TAKE с валиден key, след това допълнителен meld; Undo | [can-03-03.test.js:163](../../tests/engine/can-03-03.test.js#L163), [can-03-04.test.js:131](../../tests/engine/can-03-04.test.js#L131) |
| GR-078 | Играч с една карта в OPEN отбор с канаста, discard | [can-03-02.test.js:253](../../tests/engine/can-03-02.test.js#L253), [can-03-03.test.js:206](../../tests/engine/can-03-03.test.js#L206) |
| GR-079 | OPEN от предишен ход, още няма канаста, последен discard | [can-03-02.test.js:253](../../tests/engine/can-03-02.test.js#L253), [can-03-03.test.js:206](../../tests/engine/can-03-03.test.js#L206), [can-03-03.test.js:282](../../tests/engine/can-03-03.test.js#L282) |
| GR-080 | Непокрит opening package, последна карта за discard | [can-03-03.test.js:104](../../tests/engine/can-03-03.test.js#L104) |
| GR-081 | Празна ръка след законни сваляния, собствена red 3 на масата, discard red 3 | [can-03-02.test.js:265](../../tests/engine/can-03-02.test.js#L265), [can-03-03.test.js:206](../../tests/engine/can-03-03.test.js#L206), [can-03-03.test.js:282](../../tests/engine/can-03-03.test.js#L282) |
| GR-082 | Непразна ръка след discard на собствена red 3, различна от точно четирите black 3 | [can-03-02.test.js:265](../../tests/engine/can-03-02.test.js#L265), [can-03-03.test.js:206](../../tests/engine/can-03-03.test.js#L206), [can-03-03.test.js:282](../../tests/engine/can-03-03.test.js#L282) |
| GR-083 | Точно 5 в ръка, всичките 4 black 3 + друга карта; discard друга | [can-03-02.test.js:273](../../tests/engine/can-03-02.test.js#L273), [can-03-03.test.js:206](../../tests/engine/can-03-03.test.js#L206) |
| GR-084 | Друг играч държи и 4 black 3 при затваряне на партньора си | [can-03-03.test.js:206](../../tests/engine/can-03-03.test.js#L206) |
| GR-085 | Играч държи 1–3 black 3 при край | [can-03-03.test.js:206](../../tests/engine/can-03-03.test.js#L206), [can-03-03.test.js:270](../../tests/engine/can-03-03.test.js#L270) |
| GR-086 | Чиста канаста 7 A | [can-03-03.test.js:80](../../tests/engine/can-03-03.test.js#L80), [can-03-04.test.js:51](../../tests/engine/can-03-04.test.js#L51) |
| GR-087 | Чиста run канаста A K Q J 10 9 8 от една боя | [can-03-03.test.js:80](../../tests/engine/can-03-03.test.js#L80), [can-03-04.test.js:51](../../tests/engine/can-03-04.test.js#L51) |
| GR-088 | Pure set седмици 7/8 карти | [can-03-03.test.js:80](../../tests/engine/can-03-03.test.js#L80), [can-03-04.test.js:51](../../tests/engine/can-03-04.test.js#L51) |
| GR-089 | Mixed set A,A,A,A,W,W,W с 3 двойки като W | [can-03-03.test.js:80](../../tests/engine/can-03-03.test.js#L80), [can-03-04.test.js:51](../../tests/engine/can-03-04.test.js#L51) |
| GR-090 | Mixed run 4♥5♥6♥W8♥9♥10♥, W = TWO | [can-03-03.test.js:80](../../tests/engine/can-03-03.test.js#L80), [can-03-04.test.js:51](../../tests/engine/can-03-04.test.js#L51) |
| GR-091 | Wild 4 JOKER+3 TWO / 3 JOKER+4 TWO | [can-03-03.test.js:80](../../tests/engine/can-03-03.test.js#L80), [can-03-04.test.js:51](../../tests/engine/can-03-04.test.js#L51) |
| GR-092 | Отбор без канаста: свалени 120, ръки 130, 1 red 3, не затваря | [can-03-03.test.js:225](../../tests/engine/can-03-03.test.js#L225) |
| GR-093 | Отбор с канаста: свалени 200, бонус 500, ръка 20 (без black 3), 1 red и 1 black 3, затваря | [can-03-03.test.js:225](../../tests/engine/can-03-03.test.js#L225) |
| GR-094 | 4,5,6,7,8,9,10,J,Q,K,A,2,JOKER — по една | [can-03-03.test.js:80](../../tests/engine/can-03-03.test.js#L80) |
| GR-095 | Stock празен, куп bottom A, B, C top (различни физически карти) | [can-03-02.test.js:285](../../tests/engine/can-03-02.test.js#L285) |
| GR-096 | Активен red block при recycling | [can-03-02.test.js:285](../../tests/engine/can-03-02.test.js#L285) |
| GR-097 | Stock празен, куп само 1 карта, няма legal TAKE | [can-03-02.test.js:296](../../tests/engine/can-03-02.test.js#L296) |
| GR-098 | 10200 : 9800 | [can-03-03.test.js:236](../../tests/engine/can-03-03.test.js#L236) |
| GR-099 | 10200 : 10500 | [can-03-03.test.js:236](../../tests/engine/can-03-03.test.js#L236) |
| GR-100 | 10200 : 10200 | [can-03-03.test.js:236](../../tests/engine/can-03-03.test.js#L236) |
| GR-101 | 9995 : 9990 | [can-03-03.test.js:236](../../tests/engine/can-03-03.test.js#L236) |
| GR-102 | Завършена wild канаста и втори набор от 3 или повече W | [can-03-03.test.js:190](../../tests/engine/can-03-03.test.js#L190), [can-03-04.test.js:119](../../tests/engine/can-03-04.test.js#L119) |
| GR-103 | Незавършен wild meld от 3–6 W; опит за отделен втори незавършен meld | [can-03-03.test.js:190](../../tests/engine/can-03-03.test.js#L190), [can-03-04.test.js:119](../../tests/engine/can-03-04.test.js#L119) |
| GR-104 | Опит за замяна на вече свалена W с natural в mixed set/run | [can-03-03.test.js:190](../../tests/engine/can-03-03.test.js#L190), [can-03-04.test.js:248](../../tests/engine/can-03-04.test.js#L248) |
| GR-105 | Точно 4 black 3 в ръка, discard собствена red 3 от масата | [can-03-02.test.js:273](../../tests/engine/can-03-02.test.js#L273), [can-03-03.test.js:206](../../tests/engine/can-03-03.test.js#L206) |
| GR-106 | 10000 : 10000 | [can-03-03.test.js:236](../../tests/engine/can-03-03.test.js#L236), [can-03-04.test.js:274](../../tests/engine/can-03-04.test.js#L274) |
| GR-107 | След tie round общи резултати 9900 : 9800 | [can-03-03.test.js:236](../../tests/engine/can-03-03.test.js#L236), [can-03-04.test.js:274](../../tests/engine/can-03-04.test.js#L274) |
| GR-108 | Stock изчерпан при mandatory replacement на red 3; няма recyclable pile | [can-03-02.test.js:306](../../tests/engine/can-03-02.test.js#L306) |
| GR-109 | Вече свалени 4 natural петици; ключ 2 natural петици от ръка, top петица, куп ≥2 | [can-03-02.test.js:321](../../tests/engine/can-03-02.test.js#L321) |
| GR-110 | CLOSED праг 150; top + 6 карти от ръката образуват канаста, но липсва независимо opening package | [can-03-03.test.js:136](../../tests/engine/can-03-03.test.js#L136), [can-03-04.test.js:234](../../tests/engine/can-03-04.test.js#L234) |
| GR-111 | 4♥5♥6♥7♥ и 6♥7♥8♥9♥ от различни физически карти | [can-03-03.test.js:190](../../tests/engine/can-03-03.test.js#L190) |
| GR-112 | Wild meld от 4 W, TAKE чрез 5 W ключ и top W | [can-03-02.test.js:337](../../tests/engine/can-03-02.test.js#L337), [can-03-04.test.js:119](../../tests/engine/can-03-04.test.js#L119) |
| GR-113 | Run key 8♥9♥, top 7♥, подходяща 6♥ в ръката; играчът не я използва | [can-03-02.test.js:330](../../tests/engine/can-03-02.test.js#L330) |
