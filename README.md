# DEFCON

Šachová varianta pro dva, která se odehrává v jaderném krytu. Pěšci jsou kostky, z věží je raketové Silo ve vlastním sloupci a Skladiště a každý má v pásmu u opony ukrytý důl, rafinerii a výzkumnou stanici. V každém tahu se pohne nejdřív kostka a potom jedna figura, a pak se tajně vybere směna. Kdo dostane soupeřova Vůdce na dostřel, může nabít silo. Soupeř má pak tři tahy na jedinou otázku: je v něm bomba, nebo maketa?

**Hrát:** https://kuchartobias-source.github.io/studena-valka/

Úplná pravidla jsou v [PRAVIDLA.md](PRAVIDLA.md) a ve hře v zelené knize na poličce.

## Co tu najdete

Místnost nemá nabídku, kliká se rovnou na věci v ní:

- **Desky na šachovnici:** pět počítačových soupeřů ve čtyřech obtížnostech, nebo partie ve dvou u jednoho zařízení. Hraje se buď strategicky bez náhody, nebo s kostkami, kterými se opravdu hází. Začíná se podpisem rozkazu.
- **Telefon a rádio:** partie na dálku s přítelem přes odkaz, nebo s kýmkoli, kdo zrovna ladí stejnou stanici.
- **Nástěnka:** dvanáct krátkých lekcí od toho, o co se hraje, až po klíče o půlnoci.
- **Kniha na poličce:** úplný předpis, ve kterém se listuje.
- **Kartotéka:** dohrané partie si přehrajete s odkrytými tajemstvími obou stran.
- **Jističe:** zvuky, hudba, světla a další nastavení.
- **Hodiny:** dají se nařídit.

## Jak funguje hra na dálku

Hra nemá vlastní server. Prohlížeče si tahy posílají přes veřejné přepojovače zpráv. Co jste kam ukryli, která kostka zrovna pracovala a čím jste nabili silo, zůstává do konce partie jen u vás, soupeř dostane předem jen otisk, podle kterého to nejde poznat. Po partii se všechno odkryje a obě strany si samy přepočítají, zda hlášení souhlasila.

## Technika

Obyčejné HTML, CSS a JavaScript bez knihoven a bez sestavování. Kryt i stůl kreslí WebGL 2, kde není, nastoupí plochá deska. Písma jsou ve složce `pisma`, i s licencemi (SIL Open Font License a Apache 2.0). Místně stačí složku otevřít přes libovolný webový server.
