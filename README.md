# Studená válka

Šachová varianta pro dva, která se odehrává v jaderném krytu. Pěšci jsou kostky, věže raketová sila a každý má na své polovině ukrytý důl, rafinerii a výzkumné středisko. Silo musí nejdřív dostat soupeřova krále na dosah. Pak má soupeř tři tahy, aby rozhodl jedinou otázku: je soupeřovo silo ostré, nebo je v něm maketa?

**Hrát:** https://kuchartobias-source.github.io/studena-valka/

Úplná pravidla jsou v [PRAVIDLA.md](PRAVIDLA.md) a ve hře v zelené knize na poličce.

## Co tu najdete

Místnost nemá nabídku, kliká se rovnou na věci v ní:

- **Desky na šachovnici:** pět počítačových soupeřů ve čtyřech obtížnostech, nebo partie ve dvou u jednoho zařízení. Začíná se podpisem rozkazu.
- **Telefon a rádio:** partie na dálku s přítelem přes odkaz, nebo s kýmkoli, kdo zrovna ladí stejnou stanici.
- **Nástěnka:** dvanáct krátkých lekcí od toho, o co se hraje a jak chodí figury, až po klíče o půlnoci.
- **Kniha na poličce:** úplný předpis, ve kterém se listuje.
- **Kartotéka:** dohrané partie si přehrajete s odkrytými tajemstvími obou stran.
- **Jističe:** zvuky, hudba, světla a další nastavení.
- **Hodiny:** dají se nařídit.

## Jak funguje hra na dálku

Hra nemá vlastní server. Prohlížeče si tahy posílají přes veřejné přepojovače zpráv. Co jste kam ukryli a čím jste nabili silo, zůstává do konce partie jen u vás, soupeř dostane předem jen otisk, podle kterého to nejde poznat. Po partii se všechno odkryje a obě strany si samy přepočítají, zda hlášení souhlasila.

## Technika

Obyčejné HTML, CSS a JavaScript bez knihoven a bez sestavování. Kryt i stůl kreslí WebGL 2, kde není, nastoupí plochá deska. Místně stačí složku otevřít přes libovolný webový server.
