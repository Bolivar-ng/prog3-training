/* Probetest T11: Halbzeit-Prüfung K00–K07 im Prüfungsstil (90 Minuten, 57 Punkte)
   Format: siehe README.md. Frage-IDs niemals ändern oder neu vergeben.
   Stil wie in der Klausur: überwiegend „Was halten Sie davon? Begründen Sie.“ (3–4 Punkte),
   Code verkürzen/umschreiben (3 Punkte), wenige Ausgabe-/Verhaltensfragen (1 Punkt).
   Begründungen werden nach der Abgabe über Kernpunkte selbst bewertet.
   Alle Ausgaben und Compilerfehler wurden mit javac/java (Java 21) geprüft. */
P3.serie({
  id: 'K90-T11',
  kapitel: 'K90',
  titel: 'Probetest 11: Halbzeit-Prüfung K00–K07 (Prüfungsstil)',
  beschreibung: '20 Aufgaben, 57 Punkte, 90 Minuten. Code beurteilen und begründen (3–4 Punkte), Code verkürzen oder korrigieren (3 Punkte), Verhalten vorhersagen (1 Punkt). Themen: equals/compareTo, Exceptions, Enums, Records, Lambdas, Collections, Generics, JUnit und Mockito, Streams, Maven.',
  neu: true,
  dauer: 90,
  themen: [
    { id: 'grund', name: 'Grundlagen, Exceptions, Enums, Records' },
    { id: 'coll',  name: 'Lambdas und Collections' },
    { id: 'gen',   name: 'Generics' },
    { id: 'test',  name: 'Testen und Mocking' },
    { id: 'strm',  name: 'Streams und funktionale Interfaces' },
    { id: 'mvn',   name: 'Maven' }
  ],
  fragen: [

    { id: 'K90-T11-F01', sec: 'grund', type: 'explain', wichtig: true, kind: 'Begründen', punkte: 3, minuten: 5, t: 'compareTo mit double',
      prompt: 'In einer Klasse `Betrag` (Attribut `private double wert`) steht diese Methode. Was halten Sie davon? Falls Sie Bedenken haben, begründen Sie sie.',
      code: `@Override
public int compareTo(Betrag o) {
    return (int) (this.wert - o.wert);
}`,
      kernpunkte: [
        'Der Cast nach `int` schneidet die Nachkommastellen ab: Unterschiede kleiner als 1 (z. B. 0,30 und 0,10) ergeben **0**, die Beträge gelten als gleich.',
        'Folge: Sortierung falsch, ein `TreeSet`/`TreeMap` verliert Elemente (0,10 wird als Duplikat von 0,30 verworfen); außerdem inkonsistent zu `equals`.',
        'Besser: `return Double.compare(this.wert, o.wert);`'
      ],
      model: 'Geprüft: Ein `TreeSet` mit 0,30, 0,10 und 2,5 enthält danach nur `[0.3, 2.5]`.',
      explain: 'Die Subtraktions-Abkürzung bei `compareTo` ist fast immer gefährlich: bei `long`/`int` wegen Überlauf, bei `double` wegen Abschneiden. Die Wrapper-Klassen bieten `compare` an.' },

    { id: 'K90-T11-F02', sec: 'grund', type: 'explain', wichtig: true, kind: 'Begründen', punkte: 3, minuten: 4, t: 'equals ohne hashCode',
      prompt: 'Was halten Sie von dieser Klasse? Begründen Sie Ihre Bedenken.',
      code: `public class Punkt {
    private final int x;
    public Punkt(int x) { this.x = x; }

    @Override
    public boolean equals(Object o) {
        return o instanceof Punkt p && p.x == x;
    }
}`,
      kernpunkte: [
        '`equals` ist überschrieben, `hashCode` **nicht**: zwei gleiche Punkte haben (fast immer) verschiedene Hashcodes.',
        'Folge: `HashSet`/`HashMap` finden gleiche Objekte nicht (`set.contains(new Punkt(1))` liefert `false`, obwohl ein gleicher Punkt drin ist).',
        'Regel: Wer `equals` überschreibt, muss `hashCode` passend überschreiben, z. B. `return Integer.hashCode(x);` (oder gleich einen `record` verwenden).'
      ],
      model: 'Geprüft: `equals` liefert `true`, `contains` im HashSet trotzdem `false`.',
      explain: 'Vertrag: gleiche Objekte → gleicher Hashcode. Ein Record erfüllt das automatisch.' },

    { id: 'K90-T11-F03', sec: 'grund', type: 'explain', wichtig: true, kind: 'Begründen', punkte: 4, minuten: 6, t: 'Exception-Design',
      prompt: 'Was halten Sie von dieser Methode der Klasse `Bank`? Falls Sie Bedenken haben, begründen Sie sie.',
      code: `/**
 * liefert das Konto mit der angegebenen Nummer
 * @param nr Kontonummer
 * @return das Konto
 */
public Konto suchen(long nr) {
    try {
        if (!konten.containsKey(nr))
            throw new IllegalArgumentException("unbekannte Nummer");
        return konten.get(nr);
    } catch (IllegalArgumentException e) {
        e.printStackTrace();
        return null;
    }
}`,
      kernpunkte: [
        'Exception selbst werfen und sofort selbst fangen ist sinnlos (Exception als Sprungbefehl missbraucht).',
        '`return null` verschiebt das Problem: Der Aufrufer bekommt später eine NullPointerException an einer ganz anderen Stelle.',
        '`printStackTrace` im catch ist keine Fehlerbehandlung; außerdem gehört keine Ausgabe in eine Verarbeitungsklasse.',
        'Besser: die IllegalArgumentException **nicht** fangen, sondern werfen und im JavaDoc mit `@throws IllegalArgumentException wenn …` dokumentieren.'
      ],
      model: 'Lösung in zwei Zeilen: `if (!konten.containsKey(nr)) throw new IllegalArgumentException(…); return konten.get(nr);` plus `@throws` im JavaDoc.',
      explain: 'Typische „Exception-Unsinn“-Muster: selbst werfen und fangen, verschlucken, nur `printStackTrace`, Fehler mit `null` oder magischen Werten verstecken.' },

    { id: 'K90-T11-F04', sec: 'grund', type: 'explain', kind: 'Begründen', punkte: 3, minuten: 4, t: 'Enum mit öffentlichem Attribut',
      prompt: 'Was halten Sie von dieser Enum? Begründen Sie Ihre Bedenken.',
      code: `public enum Ampel {
    ROT, GELB, GRUEN;
    public int dauer;
}

// irgendwo im Programm:
Ampel.ROT.dauer = 5;`,
      kernpunkte: [
        'Jede Enum-Konstante gibt es nur **einmal** im ganzen Programm: Wer `Ampel.ROT.dauer` ändert, ändert es für alle Stellen, die `ROT` benutzen.',
        'Das Attribut ist `public` und nicht `final`: Verstoß gegen „Attribute immer private“, jeder kann ungültige Werte setzen.',
        'Besser: `private final int dauer` mit einem Konstruktor `ROT(30), GELB(5), GRUEN(25)` und einem Getter.'
      ],
      model: 'Der Code kompiliert, ist aber gefährlich: veränderbarer globaler Zustand.',
      explain: 'Enums sollen unveränderlich sein. Attribute werden im (automatisch privaten) Konstruktor gesetzt.' },

    { id: 'K90-T11-F05', sec: 'grund', type: 'explain', wichtig: true, kind: 'Begründen', punkte: 3, minuten: 4, t: 'Record mit Liste',
      prompt: 'Der Record soll **unveränderlich** sein. Gelingt das? Begründen Sie und verbessern Sie ihn.',
      code: `public record Warenkorb(String kunde, List<String> artikel) { }

List<String> liste = new ArrayList<>(List.of("Brot"));
Warenkorb w = new Warenkorb("Ana", liste);
liste.add("Butter");`,
      kernpunkte: [
        'Records sind nur **flach** unveränderlich: Die Referenz auf die Liste ist final, die Liste selbst nicht.',
        'Wer die übergebene Liste von außen ändert (`liste.add("Butter")`) oder `w.artikel().add(…)` aufruft, ändert den Warenkorb.',
        'Besser: im kompakten Konstruktor eine unveränderliche Kopie anlegen: `Warenkorb { artikel = List.copyOf(artikel); }`'
      ],
      model: 'Geprüft: Mit `List.copyOf` bleibt der Warenkorb `[Brot]`, und `w.artikel().add(…)` wirft eine UnsupportedOperationException.',
      explain: '`List.copyOf` wirft außerdem bei `null` eine NullPointerException, prüft also gleich mit.' },

    { id: 'K90-T11-F06', sec: 'coll', type: 'explain', wichtig: true, kind: 'Code verkürzen', punkte: 3, minuten: 4, t: 'Anonyme Klasse verkürzen',
      prompt: 'Wie kann man die Codezeilen in aktuellen Java-Versionen verkürzen? Geben Sie den neuen Code an und begründen Sie, warum das geht.',
      code: `kunden.sort(new Comparator<Kunde>() {
    @Override
    public int compare(Kunde a, Kunde b) {
        return a.getName().compareTo(b.getName());
    }
});`,
      kernpunkte: [
        'Neuer Code: `kunden.sort((a, b) -> a.getName().compareTo(b.getName()));`',
        'Begründung: `Comparator` ist ein **funktionales Interface** (genau eine abstrakte Methode `compare`), deshalb kann ein Lambda es implementieren.',
        'Parametertypen, `return` und geschweifte Klammern entfallen, weil der Rumpf nur aus einem Ausdruck besteht.'
      ],
      model: 'Noch kürzer ginge `Comparator.comparing(Kunde::getName)`, das ist aber nicht nötig.',
      explain: 'Bei Verkürzungsaufgaben immer den **Code angeben** und den Grund nennen.' },

    { id: 'K90-T11-F07', sec: 'coll', type: 'explain', wichtig: true, kind: 'Begründen', punkte: 3, minuten: 4, t: 'Löschen in der for-each-Schleife',
      prompt: 'Die Methode soll alle leeren Strings aus der Liste entfernen. Was halten Sie davon?',
      code: `public static void leereEntfernen(List<String> liste) {
    for (String s : liste)
        if (s.isEmpty())
            liste.remove(s);
}`,
      kernpunkte: [
        'Während einer for-each-Schleife wird die Liste verändert → der Iterator bemerkt das und wirft eine `ConcurrentModificationException` (z. B. bei `["", "a", "b"]`).',
        'Tückisch: Je nach Position tritt die Exception nicht immer auf (steht der leere String an vorletzter Stelle, geht es zufällig gut), der Fehler bleibt also leicht unentdeckt.',
        'Besser: `liste.removeIf(s -> s.isEmpty());` (oder ein expliziter `Iterator` mit `it.remove()`).'
      ],
      model: 'Geprüft: `["", "a", "b"]` und `["a", "b", ""]` → ConcurrentModificationException, `["a", "", "b"]` → läuft ohne Fehler.',
      explain: 'Eine Collection, über die man gerade iteriert, nie direkt verändern.' },

    { id: 'K90-T11-F08', sec: 'coll', type: 'mc', t: 'Long-Schlüssel',
      prompt: 'Was wird ausgegeben?\n`Map<Long, String> m = new HashMap<>();`\n`m.put(5L, "x");`\n`System.out.println(m.containsKey(5) + " " + m.get(5L));`',
      options: ['`true x`', '`false x`', '`false null`', 'Compilerfehler bei `containsKey(5)`'],
      answer: 1,
      explain: '`containsKey` nimmt ein `Object`. `5` wird zu einem **Integer** geboxt, und ein Integer ist nie `equals` zu einem Long → `false`. `get(5L)` benutzt den richtigen Typ → `"x"`. Der Compiler meckert nicht, weil der Parameter vom Typ `Object` ist.' },

    { id: 'K90-T11-F09', sec: 'coll', type: 'mc', t: 'TreeSet mit Comparator',
      prompt: 'Was gibt das Programm aus?\n`Set<String> s = new TreeSet<>((a, b) -> a.length() - b.length());`\n`s.add("Ei"); s.add("Öl"); s.add("Brot"); s.add("Mus");`\n`System.out.println(s.size());`',
      options: ['`4`', '`2`', '`1`', '`3`'],
      answer: 3,
      explain: 'Ein TreeSet hält Elemente, für die der Comparator **0** liefert, für gleich. „Ei“ und „Öl“ sind gleich lang, also wird „Öl“ nicht eingefügt. Übrig: Ei, Mus, Brot → 3.' },

    { id: 'K90-T11-F10', sec: 'gen', type: 'explain', wichtig: true, kind: 'Fehler beheben', punkte: 3, minuten: 4, t: 'List<Number> und List<Integer>',
      prompt: 'Der Aufruf `summe(List.of(1, 2, 3))` mit einer `List<Integer>` wird vom Compiler abgelehnt. Warum, und was müssen Sie ändern?',
      code: `public static double summe(List<Number> zahlen) {
    double s = 0;
    for (Number n : zahlen)
        s += n.doubleValue();
    return s;
}`,
      kernpunkte: [
        'Generics sind **invariant**: Eine `List<Integer>` ist keine `List<Number>`, obwohl `Integer` eine Unterklasse von `Number` ist.',
        'Lösung: `List<? extends Number> zahlen` als Parametertyp.',
        'Begründung mit der Faustregel: Die Methode **liest** nur aus der Liste → `extends`.'
      ],
      model: 'Wäre eine `List<Integer>` eine `List<Number>`, könnte die Methode ein `Double` hineinlegen. Das verhindert der Compiler.',
      explain: 'Geprüft: Mit `List<? extends Number>` kompiliert der Aufruf.' },

    { id: 'K90-T11-F11', sec: 'gen', type: 'explain', wichtig: true, kind: 'Begründen', punkte: 3, minuten: 4, t: 'Schreiben in ? extends',
      prompt: 'Diese Methode soll alle Einträge einer Liste auf 0 setzen. Sie kompiliert nicht. Warum, und wie geht es richtig?',
      code: `public static void nullen(List<? extends Number> ziel) {
    for (int i = 0; i < ziel.size(); i++)
        ziel.set(i, 0);
}`,
      kernpunkte: [
        'Hinter `? extends Number` kann z. B. eine `List<Double>` stecken; der Compiler kann nicht garantieren, dass ein `Integer` hineinpasst → kein Schreiben erlaubt.',
        'Lösung: `List<? super Integer> ziel`: Dort passt ein Integer garantiert hinein (Integer, Number oder Object).',
        'Faustregel: Die Methode **gibt Daten an** die Liste → `super`.'
      ],
      model: 'Geprüft: Mit `? super Integer` funktioniert der Aufruf mit einer `List<Integer>` und einer `List<Number>`.',
      explain: 'PECS: Producer `extends` (lesen), Consumer `super` (schreiben).' },

    { id: 'K90-T11-F12', sec: 'gen', type: 'explain', kind: 'Begründen', punkte: 3, minuten: 4, t: 'Verbotenes mit T',
      prompt: 'Der Compiler meldet drei Fehler. Nennen Sie für jede markierte Zeile den Grund.',
      code: `public class Kiste<T> {
    private static T standard;                 // (1)
    private T[] inhalt = new T[10];            // (2)
    public boolean passt(Object o) {
        return o instanceof T;                 // (3)
    }
}`,
      kernpunkte: [
        '(1) `static` gehört zur Klasse, `T` zum einzelnen Objekt (jede Kiste kann ein anderes T haben) → kein statisches Attribut vom Typ T.',
        '(2) Wegen **Type Erasure** ist T zur Laufzeit unbekannt, also kann kein Array `new T[…]` erzeugt werden.',
        '(3) Ebenfalls Type Erasure: `instanceof T` kann zur Laufzeit nicht geprüft werden.'
      ],
      model: 'Geprüft: Alle drei Zeilen erzeugen einen Compilerfehler.',
      explain: 'Weiter verboten: `new T()` und generische Exception-Klassen.' },

    { id: 'K90-T11-F13', sec: 'test', type: 'explain', wichtig: true, kind: 'Begründen', punkte: 4, minuten: 6, t: 'Ein Mockito-Test',
      prompt: '`konto` ist ein Mock, `bank` die echte getestete Bank, das Konto ist unter `nr` eingefügt. Was halten Sie von diesem Test?',
      code: `@Test
void abhebenAbgelehnt() throws GesperrtException {
    boolean ok = bank.geldAbheben(nr, BETRAG);
    Mockito.when(konto.abheben(BETRAG)).thenReturn(false);
    assertFalse(ok);
    assertEquals(BETRAG, konto.getKontostand());
}`,
      kernpunkte: [
        '`when` steht **nach** dem Aufruf und wirkt nicht mehr; `assertFalse` ist nur zufällig grün, weil ein nicht eingerichtetes `boolean` ohnehin `false` liefert.',
        'Den **Zustand eines Mocks** zu prüfen ist sinnlos: `getKontostand()` liefert beim Mock `null` (bzw. was eingerichtet wurde), der Test wird rot.',
        'Stattdessen den **Aufruf** prüfen: `verify(konto, times(1)).abheben(BETRAG)`.',
        'Weitere Situationen fehlen: gesperrtes Konto (`thenThrow`), unbekannte Nummer, Betrag `null`/negativ.'
      ],
      model: 'Richtige Reihenfolge: einrichten (`when`) → aufrufen → Ergebnis und Aufrufe prüfen.',
      explain: 'Bei Mocks prüft man Aufrufe, nicht Auswirkungen.' },

    { id: 'K90-T11-F14', sec: 'test', type: 'explain', wichtig: true, kind: 'Begründen', punkte: 4, minuten: 6, t: 'Prüft dieser Test kontoLoeschen?',
      prompt: '`kontoLoeschen(nr)` soll das Konto entfernen und `true` liefern, bzw. `false`, wenn es die Nummer nicht gibt. Prüft dieser Test sinnvoll, ob die Methode korrekt arbeitet?',
      code: `@Test
void testKontoLoeschen() {
    Bank b = new Bank(12345);
    long nr = b.girokontoErstellen(Kunde.MUSTERMANN);
    assertTrue(b.kontoLoeschen(nr));
}`,
      kernpunkte: [
        'Es wird nur der Rückgabewert geprüft, nicht, ob das Konto danach **wirklich weg** ist (z. B. `getAlleKontonummern()` enthält `nr` nicht mehr, oder `getKontostand(nr)` wirft eine Exception).',
        'Der Fall **unbekannte Nummer** → `false` fehlt.',
        'Ebenso fehlt: zweimal löschen → beim zweiten Mal `false`.',
        'Und: andere Konten bleiben beim Löschen erhalten. (Wer testet, testet alles: ein Test pro Situation.)'
      ],
      model: 'Eine Methode, die immer `true` liefert und nichts löscht, würde diesen Test bestehen. Daran sieht man, dass er zu wenig prüft.',
      explain: 'Gute Tests prüfen den Vertrag aus der JavaDoc: Rückgabe **und** Wirkung, für jede Situation.' },

    { id: 'K90-T11-F15', sec: 'strm', type: 'explain', wichtig: true, kind: 'Begründen', punkte: 4, minuten: 6, t: 'Stream mit forEach und add',
      prompt: 'Die Methode soll alle Kunden liefern, die ein Konto mit mehr als 1000 € haben. Was halten Sie davon?',
      code: `public List<Kunde> getReicheKunden() {
    List<Kunde> erg = new ArrayList<>();
    konten.values().parallelStream()
          .filter(k -> k.getKontostand().getBetrag() > 1000)
          .forEach(k -> erg.add(k.getInhaber()));
    return erg;
}`,
      kernpunkte: [
        '`forEach` mit `add` in eine Liste **außerhalb** verletzt „stateless“.',
        'Mit `parallelStream` und einer `ArrayList` können Einträge verloren gehen oder doppelt erscheinen, oder es fliegt eine Exception.',
        'Ein Kunde mit zwei reichen Konten erscheint **doppelt** (`distinct` fehlt).',
        'Besser: `.filter(…).map(k -> k.getInhaber()).distinct().toList()` mit `stream()`.'
      ],
      model: '`return konten.values().stream().filter(k -> k.getKontostand().getBetrag() > 1000).map(k -> k.getInhaber()).distinct().toList();`',
      explain: 'Das Ergebnis eines Streams wird mit der terminal Operation gesammelt, nicht von außen befüllt.' },

    { id: 'K90-T11-F16', sec: 'strm', type: 'mc', t: 'Was wird ausgegeben?',
      prompt: '`Stream.of(1, 2, 3, 4)`\n`      .filter(n -> { System.out.print(n); return n % 2 == 0; })`\n`      .map(n -> n * 10)`\n`      .findFirst();`',
      options: ['`1234`', '`12`', 'nichts, weil das Ergebnis nicht ausgegeben wird', '`1220`'],
      answer: 1,
      explain: 'Element für Element: 1 wird geprüft (ungerade), 2 wird geprüft (gerade) → `map` → `findFirst` hat sein Ergebnis, 3 und 4 werden nie geprüft. Ausgegeben wird nur im `filter`, also `12`. `findFirst` ist terminal, der Stream läuft also, auch wenn das Optional nicht benutzt wird.' },

    { id: 'K90-T11-F17', sec: 'strm', type: 'mc', t: 'Welcher Typ passt?',
      prompt: 'In einem Programm steht `x = (a, b) -> a.length() > b.length();` mit zwei Strings. Welchen Datentyp kann `x` haben?',
      options: ['`Comparator<String>`', '`BiFunction<String, String, Integer>`', '`Predicate<String>`', '`BiPredicate<String, String>`'],
      answer: 3,
      explain: 'Zwei Parameter, Ergebnis `boolean` → `BiPredicate`. `Comparator` müsste `int` liefern, `BiFunction<…, Integer>` einen Integer, und `Predicate` hat nur einen Parameter.' },

    { id: 'K90-T11-F18', sec: 'mvn', type: 'explain', kind: 'Begründen', punkte: 3, minuten: 5, t: 'pom.xml beurteilen',
      prompt: 'Was sagen Sie zu diesem Ausschnitt aus der `pom.xml`? Kann man etwas verbessern?',
      code: `<properties>
    <maven.compiler.release>25</maven.compiler.release>
</properties>
<dependencies>
    <dependency>
        <groupId>org.junit.jupiter</groupId>
        <artifactId>junit-jupiter</artifactId>
        <version>5.11.4</version>
    </dependency>
    <dependency>
        <groupId>org.mockito</groupId>
        <artifactId>mockito-core</artifactId>
    </dependency>
</dependencies>
<build>
    <plugins>
        <plugin>
            <artifactId>maven-compiler-plugin</artifactId>
            <version>3.13.0</version>
            <configuration>
                <release>\${maven.compiler.release}</release>
            </configuration>
        </plugin>
    </plugins>
</build>`,
      kernpunkte: [
        'JUnit (und Mockito) ohne `<scope>test</scope>`: Die Testbibliotheken landen im Classpath des Produktionscodes.',
        'Bei Mockito fehlt die `<version>`: Der Build bricht ab (die Version ist Pflicht, wenn sie nicht zentral verwaltet wird).',
        'Der `<configuration>`-Block ist überflüssig: Das Compiler-Plugin liest die Property `maven.compiler.release` von selbst.'
      ],
      model: 'Verbessert: beide Dependencies mit `<scope>test</scope>`, Mockito mit Version, `<configuration>` weglassen.',
      explain: 'Bei Maven-Fragen nach drei Dingen schauen: Scope, Versionen, doppelte oder überflüssige Angaben.' },

    { id: 'K90-T11-F19', sec: 'strm', type: 'explain', wichtig: true, kind: 'Fehler beheben', punkte: 3, minuten: 4, t: 'effectively final',
      prompt: 'Der Compiler meldet „local variables referenced from a lambda expression must be final or effectively final“. Warum, und wie lösen Sie das mit einem Stream?',
      code: `int summe = 0;
liste.forEach(x -> summe += x);
System.out.println(summe);`,
      kernpunkte: [
        'Ein Lambda darf lokale Variablen von außen nur benutzen, wenn sie (effectively) final sind, also nach der ersten Zuweisung nie mehr geändert werden.',
        '`summe += x` verändert die Variable → nicht effectively final.',
        'Lösung: `int summe = liste.stream().reduce(0, (a, b) -> a + b);`, so wird jedes Mal ein neuer Wert berechnet statt eine Variable verändert.'
      ],
      model: 'Geprüft: Die Variante mit `reduce` kompiliert und liefert die Summe.',
      explain: 'Auch eine klassische for-Schleife wäre eine Lösung. Gefragt war aber ein Stream.' },

    { id: 'K90-T11-F20', sec: 'strm', type: 'explain', wichtig: true, kind: 'Code schreiben', punkte: 4, minuten: 6, t: 'Stream schreiben',
      prompt: 'Schreiben Sie in der Klasse `Bank` (Attribut `Map<Long, Konto> konten`) eine Methode `public String gesperrteKunden()`: die **Vornamen** aller Kunden, die mindestens ein **gesperrtes** Konto haben, alphabetisch sortiert, ohne Doppelte, durch Komma getrennt. Nur Streams, keine Schleife.',
      kernpunkte: [
        '`filter(k -> k.isGesperrt())` auf die Konten',
        '`map(k -> k.getInhaber())` und danach `distinct()` (Doppelte bei den **Kunden** entfernen)',
        '`map(k -> k.getVorname())` und `sorted()` (natürliche Ordnung der Strings)',
        '`collect(Collectors.joining(", "))` als terminal Operation'
      ],
      model: 'Auch richtig: `distinct()` erst nach dem `map` auf den Vornamen. Dann würden aber zwei verschiedene Kunden mit gleichem Vornamen zusammenfallen, das ist hier vertretbar.',
      modelCode: `public String gesperrteKunden() {
    return konten.values().stream()
            .filter(k -> k.isGesperrt())
            .map(k -> k.getInhaber())
            .distinct()
            .map(k -> k.getVorname())
            .sorted()
            .collect(Collectors.joining(", "));
}`,
      explain: 'Vorgehen: Was passiert mit einem Element (filtern, umwandeln)? Wie entsteht das Ergebnis (String → `joining`)?' }
  ]
});
