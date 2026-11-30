/* Kapitel 07 · Serie S04: Fallaufgabe – Streams in einer Verwaltungsklasse
   Format: siehe README.md. Frage-IDs niemals ändern oder neu vergeben.
   Alle Ausgaben wurden mit javac/java ausgeführt und geprüft.
   punkte/kernpunkte: gewichtete Begründungsaufgaben wie in der Prüfung. */
P3.serie({
  id: 'K07-S04',
  kapitel: 'K07',
  titel: 'Fallaufgabe: Streams in einer Verwaltungsklasse',
  beschreibung: 'Ein Fitnessstudio verwaltet Verträge in einer Map: Mitglieder ohne Doppelte, Geburtstagsliste nach Monat und Tag, Zählen mit Period, einmal pro Person gutschreiben, toMap mit Merge, und die Frage „Stream sinnvoll oder nicht?“ begründen.',
  neu: true,
  minutenProFrage: 3,
  themen: [
    { id: 'fall', name: 'Fallaufgabe Fitnessstudio' }
  ],
  faelle: [
    { id: 'S', titel: 'Fitnessstudio mit Verträgen',
      text: `Ein **Fitnessstudio** speichert seine Verträge in einer \`Map<Long, Vertrag>\` (Schlüssel = Vertragsnummer). Ein Mitglied kann **mehrere** Verträge haben (z. B. Kurse und Sauna). Jeder Vertrag kennt sein Mitglied und den **offenen Beitrag** in Cent (> 0 heißt: das Mitglied schuldet Geld).

Die Methoden des Studios sollen mit **Streams und Lambdas** arbeiten, ohne for-Schleifen. Für die Ausgaben gelten diese Daten:
Ina (14.03.2001) hat die Verträge 1 (offen 0) und 3 (offen 2000), Max (30.01.1999) hat Vertrag 2 (offen 1500), Pia (01.12.1960) hat Vertrag 4 (offen 500), Ole (02.03.2005) hat Vertrag 5 (offen 0).`,
      code: `public record Mitglied(String name, LocalDate geburtstag) { }

public class Vertrag {
    private final long nummer;
    private final Mitglied mitglied;
    private int offenInCent;

    public Vertrag(long nummer, Mitglied mitglied, int offenInCent) { … }
    public long getNummer() { return nummer; }
    public Mitglied getMitglied() { return mitglied; }
    public int getOffenInCent() { return offenInCent; }
    public void gutschreiben(int cent) { offenInCent -= cent; }
}

public class Studio {
    private final Map<Long, Vertrag> vertraege = new HashMap<>();
    // … die Methoden aus den Teilaufgaben
}` }
  ],
  fragen: [

    { id: 'K07-S04-F01', sec: 'fall', fall: 'S', type: 'fill', wichtig: true, t: 'S1 · Mitglieder mit Schulden',
      prompt: 'Die Methode liefert alle Mitglieder, die bei mindestens einem Vertrag Geld schulden. Kein Mitglied darf doppelt vorkommen. Ergänze.',
      code: `public List<Mitglied> mitgliederMitSchulden() {
    return vertraege.values().stream()
            .[[0]](v -> v.getOffenInCent() > 0)
            .[[1]](v -> v.getMitglied())
            .[[2]]()
            .toList();
}`,
      blanks: [
        { options: ['map', 'filter', 'anyMatch', 'takeWhile'], answer: 1,
          why: 'Nur Verträge mit Schulden behalten → `filter`. `takeWhile` würde beim ersten Vertrag ohne Schulden aufhören, und die Reihenfolge einer HashMap ist zufällig.' },
        { options: ['map', 'flatMap', 'sorted', 'filter'], answer: 0,
          why: 'Aus jedem Vertrag wird sein Mitglied → `map`.' },
        { options: ['sorted', 'limit', 'distinct', 'count'], answer: 2,
          why: '`distinct` entfernt doppelte Mitglieder. Das klappt, weil `Mitglied` ein Record ist und damit `equals` nach den Komponenten hat.' }
      ],
      explain: 'Ergebnis (Reihenfolge der HashMap): Max, Ina, Pia. Ina hat zwei Verträge, erscheint aber nur einmal, weil sie nur bei einem davon Schulden hat und `distinct` danach ohnehin Doppelte entfernt.' },

    { id: 'K07-S04-F02', sec: 'fall', fall: 'S', type: 'mc', wichtig: true, t: 'S2 · Wo steht distinct?',
      prompt: 'Ein Kommilitone schreibt `.distinct()` **vor** `.map(v -> v.getMitglied())`. Was ändert sich?',
      options: [
        'Nichts, denn `distinct` wirkt immer auf das Endergebnis der ganzen Kette.',
        'Es wirft eine Exception, weil `distinct` nur direkt nach `map` erlaubt ist.',
        'Es vergleicht dann Verträge, also kann ein Mitglied doppelt erscheinen.',
        'Die Liste wird zusätzlich nach der Vertragsnummer sortiert ausgegeben.'
      ],
      answer: 2,
      explain: 'Jede Station wirkt auf das, was **in diesem Moment** im Stream ist. Vor `map` sind es Verträge, und die sind alle verschieden. Doppelte **Mitglieder** entstehen erst durch `map`, deshalb muss `distinct` danach kommen.' },

    { id: 'K07-S04-F03', sec: 'fall', fall: 'S', type: 'order', wichtig: true, t: 'S3 · Geburtstagsliste zusammenbauen',
      prompt: 'Die Methode soll Name und Geburtstag jedes Mitglieds liefern, jeweils in einer Zeile, ohne Doppelte, sortiert nach **Monat und Tag** (das Jahr spielt keine Rolle). Bringe die Stationen nach `vertraege.values().stream()` in die richtige Reihenfolge.',
      items: [
        '.map(v -> v.getMitglied())',
        '.distinct()',
        '.sorted((a, b) -> a.geburtstag().getDayOfMonth() - b.geburtstag().getDayOfMonth())',
        '.sorted((a, b) -> a.geburtstag().getMonthValue() - b.geburtstag().getMonthValue())',
        '.map(m -> m.name() + " " + m.geburtstag())',
        '.collect(Collectors.joining("\\n"))'
      ],
      explain: 'Erst zu Mitgliedern machen, Doppelte entfernen, dann sortieren. Wichtig: **erst nach Tag, dann nach Monat**. `sorted` ist stabil, deshalb bleibt bei gleichem Monat die Tagesreihenfolge erhalten. Erst am Ende wird jedes Mitglied zu Text, und `joining` verbindet die Zeilen.' },

    { id: 'K07-S04-F04', sec: 'fall', fall: 'S', type: 'mc', t: 'S4 · Warum zweimal sortieren?',
      prompt: 'Warum funktioniert „erst nach Tag, dann nach Monat sortieren“, aber nicht die umgekehrte Reihenfolge?',
      options: [
        '`sorted` ist stabil: Bei gleichem Monat bleibt die Tagesfolge erhalten.',
        'Java führt mehrere `sorted` in umgekehrter Reihenfolge aus, also zuletzt das erste.',
        'Beide Reihenfolgen liefern dasselbe, weil `sorted` die Comparatoren intern kombiniert.',
        'Das erste `sorted` wird übersprungen, weil `sorted` als terminal Operation zählt.'
      ],
      answer: 0,
      explain: 'Das letzte `sorted` bestimmt die Hauptordnung (Monat). Bei **Gleichstand** behält ein stabiles Sortierverfahren die bisherige Reihenfolge, die das erste `sorted` (Tag) hergestellt hat. Umgekehrt würde am Ende nur nach dem Tag sortiert: Der 30.01. käme dann hinter den 02.03. Alternative mit **einem** `sorted`: Vergleich über `monat * 100 + tag`.' },

    { id: 'K07-S04-F05', sec: 'fall', fall: 'S', type: 'input', wichtig: true, t: 'S5 · Was liefert die Geburtstagsliste?',
      prompt: 'Was liefert die Methode aus S3 für die Daten der Ausgangslage? (vier Zeilen)',
      code: `System.out.println(studio.geburtstagsliste());`,
      answers: ['Max 1999-01-30\nOle 2005-03-02\nIna 2001-03-14\nPia 1960-12-01'],
      explain: 'Sortiert nach Monat und Tag: 30.01. → 02.03. → 14.03. → 01.12. Ina erscheint trotz zwei Verträgen nur einmal (`distinct`). `LocalDate.toString()` liefert das ISO-Format Jahr-Monat-Tag.' },

    { id: 'K07-S04-F06', sec: 'fall', fall: 'S', type: 'bug', wichtig: true, t: 'S6 · Senioren zählen: drei Fehler',
      prompt: 'Die Methode soll die Anzahl der Mitglieder liefern, die **mindestens 67** Jahre alt sind. Markiere die fehlerhaften Zeilen und erkläre alle Fehler.',
      code: `public int anzahlSenioren() {
    return vertraege.values().stream()
            .map(v -> v.getMitglied())
            .filter(m -> Period.between(LocalDate.now(), m.geburtstag()).getYears() > 67)
            .count();
}`,
      required: [1, 4],
      extra: [3],
      model: 'Zeile 1: `count()` liefert `long`, der Rückgabetyp `int` passt nicht → Compilerfehler. Zeile 4: die Argumente von `Period.between` sind vertauscht (erst Geburtstag, dann heute), sonst ist das Alter negativ; außerdem heißt „mindestens 67“ `>= 67`, nicht `> 67`. Nach Zeile 3 fehlt `.distinct()`: Ein Senior mit zwei Verträgen würde doppelt gezählt.',
      explain: 'Bei Zähl-Aufgaben über eine Map von Verträgen fast immer prüfen: Zähle ich Verträge oder Personen? Für Personen braucht man `map` + `distinct` vor dem Zählen.' },

    { id: 'K07-S04-F07', sec: 'fall', fall: 'S', type: 'explain', wichtig: true, kind: 'Begründen', punkte: 3, minuten: 5, t: 'S7 · Genau einmal pro Mitglied',
      prompt: 'Jedes Mitglied, das **in diesem Jahr** 18 wird, bekommt einen Bonus auf **einen** seiner Verträge (welchen, ist egal). Erkläre, warum diese Lösung jedes Mitglied genau einmal beschenkt, und warum hier kein `Period` verwendet wird.',
      code: `public void bonusFuerNeue18(int cent) {
    vertraege.values().stream()
            .filter(v -> LocalDate.now().getYear() - v.getMitglied().geburtstag().getYear() == 18)
            .collect(Collectors.groupingBy(v -> v.getMitglied()))
            .values()
            .forEach(liste -> liste.get(0).gutschreiben(cent));
}`,
      kernpunkte: [
        '`filter` über die **Jahresdifferenz**: „wird in diesem Jahr 18“ gilt auch für Geburtstage später im Jahr; `Period` würde nur zählen, wer schon 18 **ist**.',
        '`groupingBy(v -> v.getMitglied())` erzeugt eine Map mit **einer Liste pro Mitglied** (alle seine passenden Verträge).',
        '`forEach` über `values()` läuft **einmal pro Liste**, also einmal pro Mitglied; `get(0)` wählt genau einen Vertrag (jede Liste hat mindestens einen).'
      ],
      model: 'Die drei Kernpunkte zusammen: Filter über das Jahr, Gruppieren pro Mitglied, einmal pro Gruppe gutschreiben.',
      explain: 'Ohne `groupingBy` (z. B. direkt `forEach(v -> v.gutschreiben(cent))`) bekäme ein Mitglied mit zwei Verträgen den Bonus doppelt.' },

    { id: 'K07-S04-F08', sec: 'fall', fall: 'S', type: 'match', wichtig: true, t: 'S8 · Stream sinnvoll oder nicht?',
      prompt: 'Das Studio hat weitere Methoden. Ordne jeder Methode die passende Begründung zu.',
      pairs: [
        ['`vertragFinden(long nr)`: einen Vertrag holen', 'kein Stream: direkter Zugriff über den Schlüssel der Map'],
        ['`kuendigen(long nr)`: einen Vertrag entfernen', 'kein Stream: verändert die Map, ein Stream darf seine Quelle nicht ändern'],
        ['`neuerVertrag(Mitglied m)`: einen Vertrag einfügen', 'kein Stream: es wird nichts durchlaufen, nur ein Element eingefügt'],
        ['`alleNamen()`: alle Namen in einem String', 'Stream: `map` + `distinct` + `Collectors.joining`'],
        ['`summeOffen()`: Summe aller offenen Beträge', 'Stream: `map` zu den Beträgen + `reduce(0, (a, b) -> a + b)`']
      ],
      explain: 'Faustregel: Stream, wenn über viele Elemente etwas **gesammelt, gefiltert oder zusammengefasst** wird. Kein Stream, wenn nur **ein** Element per Schlüssel angesprochen wird, wenn die Collection **verändert** wird oder wenn es ohne Stream kürzer ist.' },

    { id: 'K07-S04-F09', sec: 'fall', fall: 'S', type: 'explain', wichtig: true, kind: 'Code schreiben', punkte: 4, minuten: 6, t: 'S9 · Offener Betrag pro Mitglied',
      prompt: 'Schreibe `public Map<Mitglied, Integer> offenProMitglied()` mit einem Stream und ohne if: Jedes Mitglied wird auf die **Summe** der offenen Beträge aller seiner Verträge abgebildet.',
      kernpunkte: [
        'Über `vertraege.values().stream()` gestartet',
        '`Collectors.toMap` mit dem Mitglied als Schlüssel und `getOffenInCent()` als Wert',
        'dritter Parameter (Merge-Funktion) `(a, b) -> a + b` addiert die Beträge, wenn ein Mitglied mehrere Verträge hat',
        'erkannt: **ohne** Merge-Funktion wirft `toMap` bei einem doppelten Schlüssel eine `IllegalStateException` („Duplicate key“)'
      ],
      model: 'Für die Daten der Ausgangslage: Ina = 2000, Max = 1500, Pia = 500, Ole = 0.',
      modelCode: `public Map<Mitglied, Integer> offenProMitglied() {
    return vertraege.values().stream()
            .collect(Collectors.toMap(
                    v -> v.getMitglied(),       // Schlüssel
                    v -> v.getOffenInCent(),    // Wert
                    (a, b) -> a + b));          // gleicher Schlüssel → addieren
}`,
      explain: 'Die Merge-Funktion ersetzt genau das `if (map.containsKey(…)) … else …`, das man in einer Schleife schreiben müsste.' },

    { id: 'K07-S04-F10', sec: 'fall', fall: 'S', type: 'review', t: 'S10 · Review einer Studio-Methode',
      prompt: 'Welche Befunde zu dieser Methode treffen zu?',
      code: `public String schuldnerText() {
    List<String> namen = new ArrayList<>();
    vertraege.values().parallelStream()
            .filter(v -> v.getOffenInCent() > 0)
            .forEach(v -> namen.add(v.getMitglied().name()));
    return namen.stream().reduce("", (a, b) -> a + b + ", ");
}`,
      findings: [
        { text: '`forEach` mit `add` in eine Liste außerhalb ist nicht stateless; parallel können Namen fehlen oder doppelt sein.', correct: true,
          why: 'Mehrere Threads schreiben gleichzeitig in dieselbe `ArrayList`. Richtig ist, das Ergebnis mit dem Stream selbst zu sammeln.' },
        { text: 'Ein Mitglied mit zwei verschuldeten Verträgen erscheint zweimal.', correct: true,
          why: 'Es fehlt `distinct` nach dem `map` auf das Mitglied.' },
        { text: 'Der String endet mit `", "` und wird durch `reduce` ineffizient zusammengesetzt.', correct: true,
          why: '`Collectors.joining(", ")` setzt das Trennzeichen nur zwischen die Elemente und sammelt effizient.' },
        { text: '`parallelStream()` ist hier vorgeschrieben, weil die Map mehrere Einträge hat.', correct: false,
          why: 'Nichts schreibt `parallelStream` vor. Bei wenigen Elementen bringt es nur Aufwand, und mit Zustand außerhalb wird es sogar falsch.' }
      ],
      explain: 'Saubere Version: `return vertraege.values().stream().filter(v -> v.getOffenInCent() > 0).map(v -> v.getMitglied().name()).distinct().collect(Collectors.joining(", "));`' }
  ]
});
