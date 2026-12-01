/* Kapitel 08 · Zusammenfassung Threads
   Eigene Formulierungen und Beispiele, keine Folienkopien. Alle Ausgaben mit Java geprüft. */
P3.zusammenfassung('K08', 'K08 · Threads', `
<p>Ein Programm kann mehrere Dinge <strong>gleichzeitig</strong> erledigen: Jeder Ausführungsstrang heißt <strong>Thread</strong>. Das ist praktisch (eine Oberfläche bleibt bedienbar, während im Hintergrund gerechnet wird), aber gefährlich: Threads können sich gegenseitig die Daten kaputt machen.</p>

<div class="box pruefung"><b>Für die Prüfung</b>Typische Aufgaben: Ausgabe eines kleinen Thread-Programms vorhersagen (oder sagen: „nicht vorhersagbar“), <code>start()</code> gegen <code>run()</code>, erklären, warum eine Zeile wie <code>anzahl = anzahl + 1</code> kritisch ist, welches Objekt ein <code>synchronized</code> sperrt, und fehlerhaften Code mit <code>wait</code>/<code>notify</code> verbessern.</div>

<h2>1. Die Idee</h2>
<ul>
<li>Jedes Programm startet mit einem Thread, dem <strong>Hauptthread</strong> (<code>main</code>). Weitere Threads startet man selbst.</li>
<li>Gibt es weniger Prozessorkerne als Threads, <strong>wechselt</strong> die JVM ständig zwischen ihnen. Wann gewechselt wird, bestimmt sie allein.</li>
<li>Ein Thread kann deshalb <strong>an jeder beliebigen Stelle unterbrochen</strong> werden, auch mitten in einer Zeile.</li>
<li>Das Programm endet erst, wenn der <strong>letzte</strong> Thread fertig ist (Ausnahme: Hintergrund-Threads, sogenannte Daemons).</li>
</ul>

<h2>2. Einen Thread erstellen und starten</h2>
<p>Die Arbeit eines Threads steht in einem <strong>Runnable</strong> (funktionales Interface mit <code>void run()</code>, aus K07 bekannt). Meist schreibt man es als Lambda:</p>
<pre><code>Runnable aufgabe = () -> System.out.println("ich arbeite");
Thread t = new Thread(aufgabe);
t.start();                       // neuer Thread führt run() aus
System.out.println("main macht sofort weiter");</code></pre>
<p>Alternative: eine Klasse <code>extends Thread</code>, die <code>run()</code> überschreibt. Das Runnable ist flexibler, weil die Klasse dann noch von etwas anderem erben kann.</p>
<div class="box achtung"><b>start() ist nicht run()</b><code>t.start()</code> erzeugt einen <strong>neuen</strong> Ausführungsstrang, der <code>run()</code> ausführt; der Aufrufer läuft sofort weiter. <code>t.run()</code> ist ein <strong>ganz normaler Methodenaufruf</strong> im aktuellen Thread: Nichts läuft parallel. Geprüft: Bei <code>t.run()</code> liefert <code>Thread.currentThread().getName()</code> den Namen <code>main</code>. Ein Thread kann nur <strong>einmal</strong> gestartet werden; ein zweites <code>start()</code> wirft eine <code>IllegalThreadStateException</code>.</div>
<div class="box achtung"><b>run() und checked Exceptions</b><code>run()</code> darf keine checked Exception werfen (<code>throws InterruptedException</code> an <code>run()</code> ist ein Compilerfehler). Es gäbe ja niemanden, der sie auffangen könnte. Also: <strong>in run() mit try/catch fangen</strong>.</div>

<h2>3. Threads steuern</h2>
<table>
<tr><th>Methode</th><th>Wirkung</th></tr>
<tr><td><code>t.start()</code></td><td>startet <code>t</code> als neuen Thread</td></tr>
<tr><td><code>t.join()</code></td><td>der <strong>aktuelle</strong> Thread wartet, bis <code>t</code> <strong>fertig</strong> ist</td></tr>
<tr><td><code>Thread.sleep(ms)</code></td><td>der <strong>aktuelle</strong> Thread schläft (statisch! <code>t.sleep(…)</code> lässt <strong>nicht</strong> <code>t</code> schlafen)</td></tr>
<tr><td><code>Thread.currentThread()</code></td><td>welcher Thread führt gerade diese Zeile aus?</td></tr>
<tr><td><code>t.interrupt()</code></td><td>bittet <code>t</code>, aufzuhören (Abschnitt 7)</td></tr>
</table>
<p><code>sleep</code>, <code>join</code> und <code>wait</code> werfen die checked <code>InterruptedException</code>.</p>
<pre><code>Thread t = new Thread(() -> System.out.print("B"));
System.out.print("A"); t.run();  System.out.print("C");   // immer ABC
t2.start(); t2.join();  System.out.print("A");             // immer BA (t2 gibt B aus)
t3.start();             System.out.print("A");             // AB oder BA: nicht vorhersagbar!</code></pre>

<h2>4. Race Condition: das Hauptproblem</h2>
<p>Eine Buchhandlung hat 7 Bücher im Regal. Der Hauptthread legt ein Buch zurück, gleichzeitig kauft ein Käufer-Thread eines. Richtig wäre am Ende wieder 7.</p>
<table>
<tr><th>Hauptthread (+1)</th><th>Käufer (−1)</th><th>Regal</th></tr>
<tr><td><code>anzahl = getAnzahl();</code> → 7, dann <strong>unterbrochen</strong></td><td></td><td>7</td></tr>
<tr><td></td><td>liest 7, rechnet 6, schreibt 6</td><td>6</td></tr>
<tr><td>rechnet mit der <strong>alten</strong> 7: 8, schreibt 8</td><td></td><td><strong>8</strong> ✗</td></tr>
</table>
<p>Der Kauf ist verloren gegangen. Die Zeile <code>anzahl = anzahl + 1</code> sieht aus wie ein Schritt, besteht aber aus <strong>drei</strong>: lesen, rechnen, zurückschreiben. Dazwischen kann gewechselt werden.</p>
<div class="box merke"><b>Race Condition</b>Mehrere Threads arbeiten auf denselben Daten, und das Ergebnis hängt davon ab, <strong>in welcher Reihenfolge</strong> sie zufällig drankommen. Geprüft: Zwei Threads erhöhen je 100 000-mal einen gemeinsamen Zähler → mal 121 890, mal 162 679, selten 200 000. Darum sind solche Fehler so schwer zu finden.</div>
<p><strong>Typisch kritisch:</strong> ein Attribut lesen, ändern und zurückschreiben · einen Wert prüfen und danach den geprüften Wert benutzen · mehrere zusammengehörende Attribute nacheinander ändern.</p>

<h2>5. synchronized: kritische Abschnitte schützen</h2>
<p>Codezeilen, die nicht unterbrochen werden dürfen, heißen <strong>kritischer Abschnitt</strong>. Man schützt sie mit einem <strong>Sperrobjekt</strong> (Monitor):</p>
<pre><code>private static final Object SPERRE = new Object();

synchronized (SPERRE) {
    anzahl = anzahl + 1;      // kein anderer Thread kommt in einen Block mit SPERRE
}</code></pre>
<p>Bild: Das Sperrobjekt ist ein <strong>Toilettenschlüssel</strong>. Nur wer ihn hält, darf in einen Block mit <strong>demselben</strong> Objekt. Code mit einem anderen Sperrobjekt oder ganz ohne Sperre läuft trotzdem weiter. Darum müssen <strong>alle</strong> Stellen, die dieselben Daten ändern, dasselbe Objekt benutzen.</p>
<table>
<tr><th>Schreibweise</th><th>gesperrtes Objekt</th></tr>
<tr><td><code>synchronized (obj) { … }</code></td><td><code>obj</code></td></tr>
<tr><td><code>public synchronized void m()</code></td><td><code>this</code></td></tr>
<tr><td><code>public static synchronized void m()</code></td><td>das <strong>Class-Objekt</strong> der Klasse</td></tr>
</table>
<div class="box achtung"><b>Zwei Fallen</b>1) Eine <code>synchronized</code>-Instanzmethode und eine <code>static synchronized</code>-Methode sperren <strong>verschiedene</strong> Objekte und können gleichzeitig laufen. 2) Eine <code>synchronized</code>-Instanzmethode schützt ein <strong>statisches</strong> Attribut nicht, wenn jeder Thread sein <strong>eigenes</strong> Objekt hat: Jeder sperrt sein eigenes <code>this</code> (geprüft: Werte unter 200 000).</div>
<p><strong>Regeln:</strong> Blöcke <strong>kurz</strong> halten, mit nur <strong>einer</strong> nicht unterbrechbaren Aufgabe. Das Sperrobjekt möglichst „klein“ wählen, notfalls eine eigene Konstante anlegen.</p>

<h2>6. wait und notify: auf andere warten</h2>
<p>Oft muss ein Thread warten, bis ein anderer etwas erledigt hat. <strong>Schlecht</strong> ist aktives Warten:</p>
<pre><code>while (!fertig) Thread.sleep(1000);   // ✗ verschwendet Prozessorzeit, reagiert bis zu 1 s zu spät</code></pre>
<p><strong>Besser:</strong> Der Wartende legt sich schlafen und wird geweckt, sobald sich etwas ändert:</p>
<pre><code>// Thread 1 wartet                       // Thread 2 meldet
synchronized (obj) {                     synchronized (obj) {
    while (!fertig)                          fertig = true;
        obj.wait();                          obj.notifyAll();
    // weiterarbeiten                    }
}</code></pre>
<ul>
<li><code>wait()</code> legt den <strong>aktuellen</strong> Thread schlafen und <strong>gibt die Sperre frei</strong>, damit der andere überhaupt in seinen Block kommt.</li>
<li><code>notify()</code> weckt <strong>einen</strong> wartenden Thread, <code>notifyAll()</code> <strong>alle</strong>. <code>wait(ms)</code> wartet höchstens ms Millisekunden.</li>
<li>Beide stehen in <code>Object</code> und gehen nur <strong>innerhalb eines synchronized-Blocks auf dasselbe Objekt</strong>, sonst <code>IllegalMonitorStateException</code> (geprüft).</li>
<li><strong>while statt if:</strong> Nach dem Aufwachen kann die Bedingung schon wieder falsch sein (ein anderer war schneller). Darum erneut prüfen.</li>
<li><code>t.wait()</code> schickt <strong>nicht</strong> <code>t</code> schlafen, sondern den Thread, der diese Zeile ausführt.</li>
</ul>

<h2>7. Einen Thread beenden</h2>
<p>Ein Thread endet, wenn sein <code>run()</code> endet. Er muss <strong>selbst mitmachen</strong>:</p>
<ul>
<li><code>t.stop()</code> ist veraltet (kein Aufräumen, Daten bleiben halb geändert) und wirft seit Java 20 nur noch eine <code>UnsupportedOperationException</code>.</li>
<li>Eigenes Attribut <code>anhalten = true</code>, das <code>run()</code> regelmäßig prüft: geht, merkt es aber im Schlaf nicht.</li>
<li><strong>Besser: <code>t.interrupt()</code></strong>.</li>
<li><code>System.exit(0)</code> beendet das <strong>ganze</strong> Programm mit allen Threads.</li>
</ul>
<table>
<tr><th>t ist gerade …</th><th>Wirkung von <code>t.interrupt()</code></th></tr>
<tr><td>am <strong>Schlafen/Warten</strong></td><td>sofort <code>InterruptedException</code> in <code>t</code>; das Flag wird <strong>nicht</strong> gesetzt</td></tr>
<tr><td>am <strong>Rechnen</strong></td><td>nur das <strong>Interrupt-Flag</strong> wird gesetzt; das nächste <code>sleep</code>/<code>wait</code> endet sofort mit Exception</td></tr>
</table>
<pre><code>public void run() {
    while (true) {
        if (Thread.interrupted()) { aufraeumen(); return; }   // prüft UND setzt zurück
        try { Thread.sleep(1000); }
        catch (InterruptedException e) { aufraeumen(); return; }
    }
}</code></pre>
<div class="box merke"><b>interrupt() löst aus, interrupted() fragt ab</b><code>Thread.interrupted()</code> liefert das Flag und setzt es dabei <strong>zurück</strong>. Geprüft: zweimal hintereinander aufgerufen → <code>true</code>, dann <code>false</code>.</div>

<h2>8. Collections und Threads</h2>
<p><code>ArrayList</code>, <code>HashMap</code> usw. sind <strong>nicht</strong> threadsicher (das kennst du von <code>parallelStream().forEach(liste::add)</code>). Threadsicher sind:</p>
<pre><code>List&lt;String&gt; l = Collections.synchronizedList(new ArrayList&lt;&gt;());   // auch …Set, …Map
Map&lt;Long, Konto&gt; m = new ConcurrentHashMap&lt;&gt;();                    // threadsicher und schneller</code></pre>

<h2>9. Typische Fallen auf einen Blick</h2>
<ul>
<li><code>run()</code> statt <code>start()</code> aufgerufen → nichts läuft parallel.</li>
<li>Ausgabe ohne <code>join</code> vorhergesagt, obwohl sie <strong>nicht vorhersagbar</strong> ist.</li>
<li>Verschiedene Sperrobjekte (z. B. <code>synchronized (new Object())</code> oder <code>this</code> bei verschiedenen Objekten) → keine Sperre.</li>
<li><code>wait</code>/<code>notify</code> außerhalb von <code>synchronized</code> oder auf ein anderes Objekt.</li>
<li><code>if</code> statt <code>while</code> vor <code>wait()</code>.</li>
<li>Glauben, <code>interrupt()</code> halte einen Thread an: Er muss selbst reagieren.</li>
</ul>
`);
