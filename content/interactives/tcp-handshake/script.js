// No packages: Tailwind classes for layout, a CSS keyframe for the packet.
const STEPS = [
  { flag: "", dir: "right", client: "CLOSED", server: "LISTEN", explain: "The server is listening on a port. The client wants to open a connection." },
  { flag: "SYN", dir: "right", client: "SYN_SENT", server: "LISTEN", seq: "seq=100", explain: "The client sends SYN with a random starting sequence number: “I want to talk, my numbers start at 100.”" },
  { flag: "SYN-ACK", dir: "left", client: "SYN_SENT", server: "SYN_RECEIVED", seq: "seq=300 ack=101", explain: "The server acknowledges 100 (ack=101 means “I expect byte 101 next”) and sends its own sequence number, 300." },
  { flag: "ACK", dir: "right", client: "ESTABLISHED", server: "ESTABLISHED", seq: "ack=301", explain: "The client acknowledges 300. Both sides now know each other's numbers, and data can flow both ways." },
];

const $ = (id) => document.getElementById(id);
let step = 0;
let playing = false;
let timer = null;
let showSeq = true;

function render() {
  const s = STEPS[step];
  const done = step === STEPS.length - 1;
  for (const [id, state, active] of [["client", s.client, s.dir === "right" && step > 0], ["server", s.server, s.dir === "left"]]) {
    const host = $(id);
    host.querySelector(".state").textContent = state;
    host.classList.toggle("bg-mint", state === "ESTABLISHED");
    host.classList.toggle("bg-paper", state !== "ESTABLISHED");
    host.classList.toggle("active", active);
  }
  const packet = $("packet");
  packet.hidden = !s.flag;
  if (s.flag) {
    packet.textContent = s.flag + (showSeq && s.seq ? `  ${s.seq}` : "");
    packet.className = packet.className.replace(/\b(fly-right|fly-left|bg-yellow|bg-sky)\b/g, "").trim();
    void packet.offsetWidth; // restart the animation
    packet.classList.add(s.dir === "right" ? "fly-right" : "fly-left", s.dir === "right" ? "bg-yellow" : "bg-sky");
  }
  $("count").textContent = `${step}/${STEPS.length - 1}`;
  $("explain").textContent = s.explain;
  $("next").disabled = done;
  $("reset").disabled = step === 0;
  $("play").textContent = playing ? "Pause" : done ? "Replay" : "Play";
}

function tick() {
  clearTimeout(timer);
  if (!playing) return;
  if (step === STEPS.length - 1) {
    playing = false;
    return render();
  }
  timer = setTimeout(() => {
    step += 1;
    render();
    tick();
  }, 1600);
}

$("next").onclick = () => {
  step += 1;
  render();
};
$("play").onclick = () => {
  if (step === STEPS.length - 1) step = 0;
  playing = !playing;
  render();
  tick();
};
$("reset").onclick = () => {
  step = 0;
  playing = false;
  render();
  tick();
};

// Props from the article block (merged over this animation's default props).
DTA.onProps((props) => {
  showSeq = props.showSeq !== false;
  if (props.autoplay && !playing && step === 0) {
    playing = true;
    tick();
  }
  render();
});
