/* Probetest T12: Code beurteilen K05–K08 (Prüfungsstil)
   Format: siehe README.md. Frage-IDs niemals ändern oder neu vergeben.
   Typische Schwächen in sonst funktionierendem Code: überflüssige Typparameter, Tests, die
   Implementierungsdetails prüfen, widersprüchliche Mocks, plattformabhängige Zeilenumbrüche,
   umständliche Streams, falsche Zuständigkeiten bei Threads.
   Begründungen werden nach der Abgabe über Kernpunkte selbst bewertet.
   Code-Beispiele mit javac/java (Java 21) geprüft. */
P3.serie({
  id: 'K90-T12',
  kapitel: 'K90',
  titel: 'Probetest 12: Funktioniert, aber … – Code beurteilen K05–K08',
  beschreibung: '13 Aufgaben, 29 Punkte, 45 Minuten. Der Code läuft, ist aber unnötig kompliziert, testet das Falsche oder verteilt Aufgaben falsch. Erkennen, begründen, besser machen: Generics, JUnit und Mockito, Streams, Threads.',
  neu: true,
  dauer: 45,
  themen: [
    { id: 'gen',  name: 'Generics' },
    { id: 'test', name: 'Testen und Mocking' },
    { id: 'strm', name: 'Streams' },
    { id: 'thr',  name: 'Threads' }
  ],
  fragen: [

    { id: 'K90-T12-F01', sec: 'gen', type: 'explain', wichtig: true, kind: 'Begründen', punkte: 3, minuten: 4, t: 'Ein Typparameter zu viel',
      prompt: 'In der generischen Klasse `Regal<T extends Comparable<? super T>>` steht diese Methode. Was halten Sie davon? Falls Sie Bedenken haben, begründen Sie sie.',
      code: `/**
 * prüft, ob das Regal ein Element enthält, das größer ist als grenze
 * @param <E> Typ der Grenze
 * @param grenze Vergleichswert
 * @return true, wenn es ein größeres Element gibt
 */
public <E extends Comparable<? super T>> boolean enthaeltGroesseres(E grenze) {
    for (T t : inhalt)
        if (grenze.compareTo(t) < 0)
            return true;
    return false;
}`,
      kernpunkte: [
        'Der Typparameter `<E>` ist **unnötig**: Er kommt nur **ein einziges Mal** in der Signatur vor (als Parametertyp).',
        'Ein Parameter vom Typ `Comparable<? super T>` nimmt ohnehin **Objekte aller Klassen** an, die dieses Interface implementieren (ganz normaler Polymorphismus, Unterklassen eingeschlossen).',
        'Besser: `public boolean enthaeltGroesseres(Comparable<? super T> grenze)` und `@param <E>` streichen. Ein eigener Typparameter lohnt sich nur, wenn er **mehrere Stellen verbindet** (z. B. Parameter und Rückgabetyp).'
      ],
      model: 'Funktioniert, ist aber unnötig kompliziert: <E> wird nur einmal benutzt und bringt nichts, was der Parametertyp Comparable<? super T> nicht schon kann. Ohne <E> ist die Methode kürzer und genauso flexibel.',
      explain: 'Faustregel: Steht eine Typvariable nur einmal in der Signatur, kann man sie durch ihre Schranke (oder eine Wildcard) ersetzen.' },

    { id: 'K90-T12-F02', sec: 'gen', type: 'mc', t: 'Wann lohnt sich <E>?',
      prompt: 'Bei welcher Methode ist der eigene Typparameter `<E>` **wirklich nötig**?',
      options: [
        '`static <E> void drucke(E e)`, gibt e mit println aus',
        '`static <E extends Number> double alsDouble(E zahl)`',
        '`static <E> E erstes(List<E> liste)`',
        '`static <E extends Comparable<E>> void pruefe(E e)`, ruft nur `e.compareTo(e)` auf'
      ],
      answer: 2,
      explain: 'Nur bei `erstes` verbindet `E` zwei Stellen: Der Rückgabetyp ist genau der Elementtyp der Liste. Bei den anderen kommt `E` nur als Parametertyp vor: `Object`, `Number` bzw. `Comparable<?>` als Parametertyp leisten dasselbe. (Bei `pruefe` ist es Geschmackssache, die Typvariable verbindet aber nichts nach außen.)' },

    { id: 'K90-T12-F03', sec: 'test', type: 'explain', wichtig: true, kind: 'Begründen', punkte: 3, minuten: 4, t: 'Test prüft die Reihenfolge',
      prompt: 'Die JavaDoc von `lager.umbuchen(a, b, menge)` sagt nur: „bucht menge von Lager a nach Lager b um“. Was halten Sie von diesem Test? Falls Sie Bedenken haben, begründen Sie sie.',
      code: `@Test
void umbuchenKlappt() {
    Mockito.when(a.entnehmen(5)).thenReturn(true);

    assertTrue(lager.umbuchen(a, b, 5));

    InOrder reihenfolge = Mockito.inOrder(a, b);
    reihenfolge.verify(a).entnehmen(5);
    reihenfolge.verify(b).einlagern(5);
}`,
      kernpunkte: [
        'Der Test prüft die **Reihenfolge** der Aufrufe, obwohl sie **nirgends dokumentiert** ist. Sie ist ein **Implementierungsdetail**.',
        'Eine andere, **korrekte** Implementierung (z. B. erst einlagern, dann entnehmen, bei Fehlschlag zurückbuchen) würde den Test **scheitern** lassen: Der Test ist zu streng.',
        'Besser: ohne `InOrder` nur prüfen, dass beide Aufrufe stattfinden (`Mockito.verify(a).entnehmen(5); Mockito.verify(b).einlagern(5);`). `InOrder` nur, wenn die Reihenfolge zur dokumentierten Schnittstelle gehört.'
      ],
      model: 'Getestet wird, was dokumentiert ist, nicht wie es intern umgesetzt wurde. Die Reihenfolge steht nicht in der JavaDoc, also darf der Test sie nicht verlangen.',
      explain: 'Ein guter Test bleibt grün, solange die Methode ihren Vertrag erfüllt, egal wie sie intern aufgebaut ist.' },

    { id: 'K90-T12-F04', sec: 'test', type: 'explain', wichtig: true, kind: 'Begründen', punkte: 3, minuten: 4, t: 'Ein widersprüchlicher Mock',
      prompt: 'Getestet wird, dass `bank.abbuchen(nr, betrag)` bei einem gesperrten Konto `false` liefert. Was halten Sie von der Einrichtung des Mocks? Falls Sie Bedenken haben, begründen Sie sie.',
      code: `@Test
void abbuchenKontoGesperrt() throws GesperrtException {
    Mockito.when(konto.abheben(BETRAG))
           .thenThrow(new GesperrtException(nr));

    assertFalse(bank.abbuchen(nr, BETRAG));
}`,
      kernpunkte: [
        'Der Mock ist **in sich widersprüchlich**: `abheben` wirft eine GesperrtException, aber `isGesperrt()` ist nicht eingerichtet und liefert beim Mock **false**.',
        'Prüft eine andere, **korrekte** Implementierung von `abbuchen` **vorher** `isGesperrt()`, sieht sie ein nicht gesperrtes Konto und verhält sich anders: Der Test kann dann **zu Unrecht scheitern** (oder etwas anderes testen als gedacht).',
        'Besser: Mocks **konsistent** einrichten, also zusätzlich `Mockito.when(konto.isGesperrt()).thenReturn(true);`.'
      ],
      model: 'Ein Mock soll sich wie ein echtes Objekt in genau diesem Zustand verhalten. Ein gesperrtes Konto, das bei isGesperrt() false sagt, gibt es in Wirklichkeit nicht.',
      explain: 'Mocks so einrichten, dass der Test für jede korrekte Implementierung gilt, nicht nur für die eine, die man gerade vor Augen hat.' },

    { id: 'K90-T12-F05', sec: 'test', type: 'multi', wichtig: true, t: 'Welche Tests fehlen?',
      prompt: 'Die JavaDoc von `ueberweisen(von, nach, betrag, zweck)` enthält `@throws NullPointerException wenn betrag oder zweck null ist` und `@throws IllegalArgumentException wenn betrag negativ ist`. Vorhanden sind nur Tests für den Erfolgsfall und für unbekannte Kontonummern. Welche Tests gehören noch dazu? (Mehrere Antworten möglich)',
      options: [
        '`betrag` ist null: NullPointerException, kein Konto wird angesprochen',
        'negativer Betrag: IllegalArgumentException, kein Konto wird angesprochen',
        '`zweck` ist null: NullPointerException',
        'prüfen, dass zuerst abgebucht und danach gutgeschrieben wird',
        'prüfen, dass die Bank intern eine HashMap für die Konten benutzt'
      ],
      answer: [0, 1, 2],
      explain: 'Wer testet, testet alles, was die JavaDoc verspricht, also auch jede @throws-Zeile. Reihenfolge und interne Datenstruktur sind dagegen Implementierungsdetails. Oft deckt so ein Test auf, dass die Methode die Prüfung gar nicht macht.' },

    { id: 'K90-T12-F06', sec: 'strm', type: 'mc', t: 'Zeilen verbinden',
      prompt: 'Was ist an dieser Zeile auszusetzen?\n`.collect(Collectors.joining("\\n"));`',
      options: [
        'Nichts, `"\\n"` ist auf allen Systemen der Zeilenumbruch',
        '`joining` braucht zusätzlich immer ein Präfix und ein Suffix als Parameter',
        '`"\\n"` ist plattformabhängig, besser `System.lineSeparator()`',
        '`joining` funktioniert nur bei einem parallelen Stream zuverlässig'
      ],
      answer: 2,
      explain: 'Windows benutzt als Zeilenumbruch `"\\r\\n"`, Linux und macOS `"\\n"`. `System.lineSeparator()` liefert den Umbruch des Systems, auf dem das Programm läuft.' },

    { id: 'K90-T12-F07', sec: 'strm', type: 'explain', wichtig: true, kind: 'Umschreiben', punkte: 3, minuten: 5, t: 'Summen pro Kunde',
      prompt: 'Schreiben Sie die Methode mit einem Stream um. Neuen Code angeben.',
      code: `public Map<Kunde, Geldbetrag> getGesamtkontostaende() {
    Map<Kunde, Geldbetrag> gesamt = new HashMap<>();
    for (Konto k : konten.values()) {
        Kunde inhaber = k.getInhaber();
        if (gesamt.containsKey(inhaber))
            gesamt.put(inhaber, gesamt.get(inhaber).plus(k.getKontostand()));
        else
            gesamt.put(inhaber, k.getKontostand());
    }
    return gesamt;
}`,
      kernpunkte: [
        'Stream über `konten.values()`, Ergebnis mit `Collectors.toMap(...)` sammeln.',
        'Schlüssel: der Inhaber (`Konto::getInhaber`), Wert: der Kontostand (`Konto::getKontostand`).',
        '**Dritter Parameter** von `toMap` für doppelte Schlüssel: zwei Kontostände desselben Kunden addieren (`Geldbetrag::plus`). Ohne ihn gibt es bei zwei Konten eines Kunden eine IllegalStateException.'
      ],
      model: 'Die Unterscheidung „schon drin / noch nicht drin“ übernimmt die Merge-Funktion von toMap.',
      modelCode: `public Map<Kunde, Geldbetrag> getGesamtkontostaende() {
    return konten.values().stream()
            .collect(Collectors.toMap(
                    Konto::getInhaber,
                    Konto::getKontostand,
                    Geldbetrag::plus));
}`,
      explain: 'Die häufigste Falle: toMap ohne Merge-Funktion. Sobald ein Kunde zwei Konten hat, wirft es „Duplicate key“.' },

    { id: 'K90-T12-F08', sec: 'strm', type: 'explain', wichtig: true, kind: 'Begründen', punkte: 3, minuten: 4, t: 'Zweimal sortiert',
      prompt: 'Die Kunden sollen nach Monat und Tag ihres Geburtstags sortiert werden (ohne Jahr). Was halten Sie von dieser Lösung? Falls Sie Bedenken haben, begründen Sie sie.',
      code: `kunden.stream()
      .sorted((a, b) -> a.getGeburtstag().getDayOfMonth() - b.getGeburtstag().getDayOfMonth())
      .sorted((a, b) -> a.getGeburtstag().getMonthValue() - b.getGeburtstag().getMonthValue())
      .map(k -> k.getName() + ": " + k.getGeburtstag())
      .toList();`,
      kernpunkte: [
        'Das Ergebnis stimmt, aber **nur, weil `sorted` bei geordneten Streams stabil ist**: Die zweite Sortierung erhält bei gleichem Monat die Tag-Reihenfolge der ersten. Das muss der Leser erst einmal durchschauen: **schwer zu verstehen**.',
        '**Ineffizient**: Es wird **zweimal** sortiert, obwohl einmal reicht.',
        'Besser **ein** Comparator: `Comparator.comparing((Kunde k) -> MonthDay.from(k.getGeburtstag()))` oder `comparingInt(Monat).thenComparingInt(Tag)`.'
      ],
      model: 'Eine Sortierung mit einem zusammengesetzten Comparator sagt direkt, was gemeint ist: erst nach Monat, bei Gleichheit nach Tag.',
      explain: 'Achtung: Die Reihenfolge der beiden sorted-Aufrufe ist entscheidend. Vertauscht man sie, wird am Ende nur nach dem Tag sortiert.' },

    { id: 'K90-T12-F09', sec: 'strm', type: 'explain', kind: 'Umschreiben', punkte: 3, minuten: 5, t: 'Umweg über eine Map',
      prompt: 'Jeder Kunde, der dieses Jahr 18 wird, bekommt auf **eines** seiner Konten den Betrag. Die Lösung funktioniert. Geht es auch ohne die zwischendurch erzeugte Map, nur mit Streams? Neuen Code angeben.',
      code: `konten.values().stream()
      .filter(k -> LocalDate.now().getYear() - k.getInhaber().getGeburtstag().getYear() == 18)
      .collect(Collectors.groupingBy(k -> k.getInhaber()))
      .values()
      .forEach(kontenDesKunden -> kontenDesKunden.get(0).einzahlen(betrag));`,
      kernpunkte: [
        'Erst von den Konten zu den **Kunden** (`map(Konto::getInhaber)`) und mit `distinct()` jeden Kunden **einmal** behalten, dann nach dem Alter filtern.',
        'Zu jedem Kunden **irgendein** Konto suchen: innerer Stream über `konten.values()` mit `filter(k -> k.getInhaber().equals(kunde))` und `findAny()`.',
        'Am Ende `forEach(k -> k.einzahlen(betrag))`. So entsteht keine Hilfs-Map mit allen Konten jedes Kunden.'
      ],
      model: 'Die Map wurde nur gebaut, um „ein Konto pro Kunde“ zu bekommen. Das geht auch direkt: Kunden eindeutig machen, dann pro Kunde ein Konto suchen.',
      modelCode: `konten.values().stream()
      .map(Konto::getInhaber)
      .distinct()
      .filter(kunde -> LocalDate.now().getYear() - kunde.getGeburtstag().getYear() == 18)
      .map(kunde -> konten.values().stream()
              .filter(k -> k.getInhaber().equals(kunde))
              .findAny()
              .orElseThrow())
      .forEach(k -> k.einzahlen(betrag));`,
      explain: 'orElseThrow ist hier sicher: Der Kunde stammt ja selbst aus einem der Konten.' },

    { id: 'K90-T12-F10', sec: 'thr', type: 'explain', wichtig: true, kind: 'Begründen', punkte: 3, minuten: 4, t: 'Wer macht nebenläufig?',
      prompt: 'Was halten Sie von dieser Klasse? Falls Sie Bedenken haben, begründen Sie sie.',
      code: `/**
 * ein nebenläufig laufender Fortschrittsbalken
 */
public class Fortschritt {
    /**
     * lässt den Balken bis 100 laufen
     */
    public void laufen() {
        for (int i = 0; i <= 100; i++) {
            anzeigen(i);
            try { Thread.sleep(50); }
            catch (InterruptedException e) { return; }
        }
    }
}

//Aufruf in der Oberfläche:
new Thread(() -> balken.laufen()).start();`,
      kernpunkte: [
        'Die JavaDoc ist **falsch**: `laufen()` ist **nicht** von sich aus nebenläufig, die Methode läuft in dem Thread, der sie aufruft.',
        'Nebenläufig wird der Balken erst **von außen** durch den Aufrufer (`new Thread(...)` in der Oberfläche). **Jede Klasse ist für ihre eigene Aufgabe zuständig**: Der Balken läuft, der Aufrufer entscheidet über die Nebenläufigkeit.',
        'Die Aufteilung selbst ist gut, nur die Doku muss es richtig sagen, z. B. „laufen() blockiert den Aufrufer; für nebenläufigen Ablauf in einem eigenen Thread aufrufen“.'
      ],
      model: 'Der Code ist sauber aufgeteilt, beschreibt sich aber falsch. Wer nur die JavaDoc liest, würde laufen() aus der Oberfläche direkt aufrufen und sie damit einfrieren.',
      explain: 'Dokumentation ist Teil der Schnittstelle. Eine falsche Zusicherung ist genauso ein Fehler wie falscher Code.' },

    { id: 'K90-T12-F11', sec: 'thr', type: 'review', wichtig: true, t: 'Review: Threads in einer Liste',
      prompt: 'Jeder Klick auf „Start“ startet einen Läufer-Thread; „Alle stoppen“ unterbricht alle. Welche Befunde treffen zu?',
      code: `private List<Thread> laeufer = new ArrayList<>();

public void starten() {
    Thread t = new Thread(() -> laufen(500, () -> anzeige.entfernen()));
    laeufer.add(t);
    t.start();
}

public void alleStoppen() {
    for (Thread t : laeufer)
        t.interrupt();
    laeufer.clear();
}

/**
 * …
 * @param amEnde wird am Ende ausgeführt
 * @throws IllegalArgumentException wenn amEnde null ist
 */
public void laufen(int schritte, Runnable amEnde) { … }`,
      findings: [
        { text: 'Läufer, die von allein fertig werden, bleiben für immer in der Liste stehen.', correct: true, why: 'Geleert wird nur in `alleStoppen`. Besser trägt sich jeder Thread am Ende selbst aus.' },
        { text: 'Sollen sich die Threads selbst austragen, braucht man eine threadsichere Liste (z. B. CopyOnWriteArrayList).', correct: true, why: 'Dann ändern mehrere Threads gleichzeitig die Liste, eine ArrayList ist dafür nicht sicher.' },
        { text: '`@throws IllegalArgumentException` für `amEnde == null` ist ungünstig: null kann einfach „nichts tun“ bedeuten.', correct: true, why: 'Wenn am Ende nichts zu tun ist, ist das kein Fehler. `if (amEnde != null) amEnde.run();` reicht.' },
        { text: '`interrupt()` auf einen bereits beendeten Thread wirft eine Exception.', correct: false, why: 'Bei einem beendeten Thread hat `interrupt()` einfach keine Wirkung.' },
        { text: '`laeufer.clear()` in `alleStoppen` wirft eine ConcurrentModificationException.', correct: false, why: 'Die Schleife ist vorher zu Ende, und hier ändert nur ein Thread die Liste.' }
      ],
      explain: 'Läuft fehlerfrei, ist aber nicht zu Ende gedacht: Die Liste wächst bei jedem fertigen Läufer.' },

    { id: 'K90-T12-F12', sec: 'thr', type: 'explain', wichtig: true, kind: 'Begründen', punkte: 3, minuten: 4, t: 'Die Uhr in der Oberfläche',
      prompt: 'Im Konstruktor einer Oberfläche wird eine Uhr (Anzeige `HH:mm`) gestartet. Was halten Sie davon? Falls Sie Bedenken haben, begründen Sie sie.',
      code: `Thread uhr = new Thread(() -> {
    while (!Thread.interrupted()) {
        LocalTime jetzt = LocalTime.now();
        String text = String.format("%02d:%02d", jetzt.getHour(), jetzt.getMinute());
        Platform.runLater(() -> anzeige.setText(text));
        try {
            Thread.sleep(1000);
        } catch (InterruptedException e) {
            return;
        }
    }
});
uhr.setDaemon(true);
uhr.start();`,
      kernpunkte: [
        'Die Anzeige wird **jede Sekunde** aktualisiert, obwohl sich `HH:mm` nur **einmal pro Minute** ändert: 59 von 60 Durchläufen sind umsonst. Besser bis zur nächsten vollen Minute schlafen, z. B. `(60 - jetzt.getSecond()) * 1000L`, mit Konstanten statt Zahlen.',
        'Die Reaktion auf einen Interrupt (`while (!Thread.interrupted())`, `return` im catch) ist **sinnlos**: `uhr` ist eine lokale Variable, das Thread-Objekt ist **nirgends zugreifbar**, also kann niemand `interrupt()` aufrufen.',
        'Beendet wird die Uhr über **`setDaemon(true)`** mit dem Programmende. Das ist richtig, also reicht `while (true)` und im catch ein ehrlicher Kommentar.'
      ],
      model: 'Funktioniert, aber weckt den Thread 60-mal pro Minute ohne Grund und tut so, als könne man ihn unterbrechen, obwohl ihn niemand kennt.',
      explain: 'Plus: `Platform.runLater` ist hier richtig, weil Oberflächenelemente nur im JavaFX-Thread geändert werden dürfen.' },

    { id: 'K90-T12-F13', sec: 'thr', type: 'mc', t: 'Am Ende nichts zu tun',
      prompt: '`void laufen(int schritte, Runnable amEnde)` soll am Ende `amEnde` ausführen. Wie geht man am sinnvollsten mit `amEnde == null` um?',
      options: [
        'IllegalArgumentException werfen und mit @throws dokumentieren',
        'null bedeutet „am Ende nichts tun“: `if (amEnde != null) amEnde.run();`',
        'gar nicht prüfen, die NullPointerException zeigt den Fehler ja',
        'ein leeres Runnable in einem statischen Attribut speichern und immer dieses ausführen'
      ],
      answer: 1,
      explain: 'Dass am Ende nichts passieren soll, ist ein ganz normaler Wunsch und kein Fehler. In der JavaDoc steht dann: „bei null passiert am Ende nichts“. Eine Exception für einen harmlosen Fall zwingt jeden Aufrufer zu einem leeren Lambda.' }
  ]
});
