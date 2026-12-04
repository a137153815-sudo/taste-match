export function makeTasteCard(result) {
  const canvas = document.createElement("canvas");
  canvas.width = 840;
  canvas.height = 1120;
  const ctx = canvas.getContext("2d");
  const ink = "#20241f";
  const paper = "#fbfbf8";
  const muted = "#60655e";
  const accent = "#385c49";
  const alert = "#934533";
  const fonts = '"PingFang SC", "Microsoft YaHei", system-ui, sans-serif';

  function write(text, x, y, size, weight = 650, color = ink, maxWidth = 700) {
    ctx.font = `${weight} ${size}px ${fonts}`;
    ctx.fillStyle = color;
    ctx.fillText(text, x, y, maxWidth);
  }

  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "#dcded7";
  ctx.lineWidth = 2;

  function rule(y) {
    ctx.beginPath();
    ctx.moveTo(64, y);
    ctx.lineTo(776, y);
    ctx.stroke();
  }

  write("好友口味默契测试", 64, 93, 28, 650, muted);
  write(result.reaction, 64, 177, 57, 750);
  write(`${result.percent}%`, 60, 285, 105, 750, ink, 326);
  write(`${result.score}/${result.rows.length} 合拍`, 410, 275, 30, 650, muted);

  const columns = [64, 250, 476, 722];
  ["口味", result.creatorName, result.guestName, "对比"].forEach((title, index) => {
    write(title, columns[index], 370, 24, 650, muted, index === 3 ? 54 : 186);
  });
  rule(388);
  result.rows.forEach((row, index) => {
    const top = 388 + index * 67;
    [row.label, row.host, row.guest].forEach((title, col) => {
      write(title, columns[col], top + 43, 26, col === 0 ? 650 : 500, ink, 190);
    });
    write(row.matched ? "相同" : "不同", columns[3], top + 43, 22, 600, row.matched ? accent : alert, 54);
    rule(top + 67);
  });
  write("咱俩能吃到一桌吗？", 64, 1050, 25, 600, muted);
  return canvas.toDataURL("image/png");
}
