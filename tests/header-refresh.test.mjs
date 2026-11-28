import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";

test("cabeçalho usa navegação real e mantém contato oficial", async()=>{
  const html=await readFile("index.html","utf8");
  for(const id of ["inicio","categorias","catalogo","contato"]){
    assert.ok(html.includes(`data-header-section="${id}"`));
  }
  assert.match(html,/href="https:\/\/wa\.me\/5588921917797"/);
  assert.match(html,/id="header-search"/);
  assert.match(html,/id="menu-toggle"/);
});

test("abertura apresenta marca, busca real e conteúdo sem imagem sintética",async()=>{
  const html=await readFile("index.html","utf8");
  assert.ok(html.includes('id="hero-title"'));
  assert.ok(html.includes('class="hero-content"'));
  assert.ok(html.includes("JAGUARIBARA · CE"));
  assert.ok(!html.includes('hero-editorial.webp'));
  assert.equal((html.match(/id="search-input"/g)||[]).length,1);
  assert.ok(html.indexOf('id="search-form"')<html.indexOf('id="categorias"'));
  assert.ok(html.includes('enterkeyhint="search"'));
});

test("componentes visuais têm versão mobile e movimento reduzido",async()=>{
  const css=await readFile("styles.css","utf8");
  assert.match(css,/\.category-tiles\{display:grid/);
  assert.match(css,/@media\(min-width:560px\)/);
  assert.match(css,/@media\(min-width:800px\)/);
  assert.match(css,/prefers-reduced-motion:reduce/);
  assert.match(css,/:focus-visible/);
});
test("navegação ativa é atualizada conforme a seção no viewport",async()=>{
  const app=await readFile("src/app.mjs","utf8");
  const ui=await readFile("styles.css","utf8");
  assert.match(app,/const headerLinks=\[\.\.\.document\.querySelectorAll\("\[data-header-section\]"\)\]/);
  assert.match(app,/link\.setAttribute\("aria-current","location"\)/);
  assert.ok(ui.includes('.header-nav a[aria-current]'));
});
