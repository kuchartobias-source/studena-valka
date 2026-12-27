# Studená válka

Šachová varianta pro dva, která se odehrává v jaderném krytu. Pěšci jsou kostky, věže raketová sila a každý má na své polovině ukrytý důl, rafinerii a výzkumné středisko. Celá partie se točí kolem jediné otázky: je soupeřovo silo ostré, nebo je v něm maketa?

**Hrát:** https://kuchartobias-source.github.io/studena-valka/

Úplná pravidla jsou v [PRAVIDLA.md](PRAVIDLA.md) a ve hře pod cedulí **Předpisy**.

## Co tu najdete

- **Výcvik:** šest krátkých lekcí přímo na stole.
- **Hrát:** šest počítačových soupeřů ve čtyřech obtížnostech, nebo partie ve dvou u jednoho zařízení.
- **Na dálku:** s přítelem přes odkaz, nebo s kýmkoli, kdo zrovna hledá soupeře.
- **Archiv:** dohrané partie si přehrajete s odkrytými tajemstvími obou stran.

## Jak funguje hra na dálku

Hra nemá vlastní server. Prohlížeče si tahy posílají přes veřejné přepojovače zpráv. Co jste kam ukryli a čím jste nabili silo, zůstává do konce partie jen u vás, soupeř dostane předem jen otisk, podle kterého to nejde poznat. Po partii se všechno odkryje a obě strany si samy přepočítají, zda hlášení souhlasila.

## Technika

Obyčejné HTML, CSS a JavaScript bez knihoven a bez sestavování. Kryt i stůl kreslí WebGL 2, kde není, nastoupí plochá deska. Místně stačí složku otevřít přes libovolný webový server.
