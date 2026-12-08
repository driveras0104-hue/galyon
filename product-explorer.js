'use strict';

(() => {
  const explorer = document.getElementById('lineas');
  if (!explorer?.classList.contains('product-explorer')) return;

  // Each formulation keeps its own uses and verified technical information.
  const formulations = {
    tricho: [{
      sku: 'tricho-trichoderma', species: 'Trichoderma spp.', image: 'tricho-1l',
      label: 'Líquido · 1 litro',
      title: 'Que los hongos del suelo no frenen tu cultivo.',
      description: 'Coloniza la zona de las raíces y compite con hongos del suelo por espacio y alimento. Un aliado desde el establecimiento del cultivo.',
      targets: ['Mal del talluelo', 'Pudriciones de raíces'],
      type: 'Biofungicida y bioestimulante', formats: '1 litro · Galón de 4 litros',
      art: ['raices', 'raices']
    }, {
      sku: 'tricho-sustrato-1kg', species: 'Trichoderma spp.',
      label: 'Sustrato sólido · 1 kg',
      imageUrl: 'assets/tricho-sustrato-etiqueta-1kg.webp?v=5.8.17',
      title: 'El aliado de tus raíces, en formato sólido.',
      description: 'Trichoderma en sustrato sólido para acompañar el cuidado de raíces y el manejo preventivo de hongos del suelo. Te orientamos sobre su preparación y uso según tu cultivo.',
      targets: ['Mal del talluelo', 'Pudriciones de raíces'],
      type: 'Biofungicida y bioestimulante', formats: '1 kg', formulation: 'Sustrato sólido',
      art: ['raices', 'raices']
    }],
    bact: [{
      sku: 'bact-subtilis', species: 'Bacillus subtilis', image: 'subtilis-1l',
      title: 'Que las manchas no ganen terreno.',
      description: 'Compite en la superficie de la planta y produce metabolitos que ayudan a limitar el avance de ciertos hongos y bacterias. Prevención que acompaña a tu cultivo.',
      targets: ['Moho gris', 'Tizón temprano', 'Manchas bacterianas'],
      type: 'Bioinsumo microbiológico', formats: '1 litro',
      art: ['bacillus-flagelos', 'bacillus-endospora']
    }, {
      sku: 'bact-amyloliquefaciens', species: 'Bacillus amyloliquefaciens', image: 'amyloliquefaciens-1l',
      title: 'Anticípate al daño. Dale ventaja a tu cultivo.',
      description: 'Forma biopelículas y produce compuestos que dificultan el desarrollo de ciertos patógenos. Una bacteria aliada para el manejo preventivo de raíces, flores y frutos.',
      targets: ['Monilia en cacao', 'Antracnosis', 'Moho gris'],
      type: 'Bioinsumo microbiológico', formats: '1 litro',
      art: ['bacillus-endospora', 'bacillus-flagelos']
    }],
    insecta: [{
      sku: 'insecta-bt', species: 'Bacillus thuringiensis', image: 'bt-1l',
      title: 'Frena a las orugas antes de que el daño crezca.',
      description: 'Actúa cuando las larvas ingieren el producto sobre las hojas. Aplicarlo sobre orugas pequeñas y con buena cobertura hace la diferencia.',
      targets: ['Gusano cogollero', 'Orugas de las coles', 'Larvas defoliadoras'],
      type: 'Bioinsecticida bacteriano', formats: '1 litro',
      art: ['bacillus-flagelos', 'raices']
    }, {
      sku: 'insecta-beauveria', species: 'Beauveria bassiana', image: 'beauveria-1l',
      title: 'La plaga se mueve. Tu manejo también.',
      description: 'Sus esporas entran en contacto con el insecto, germinan y penetran su cutícula. Una herramienta biológica para actuar sobre las plagas objetivo.',
      targets: ['Broca del café', 'Mosca blanca', 'Trips'],
      type: 'Bioinsecticida fúngico', formats: '1 litro',
      art: ['raices', 'raices']
    }, {
      sku: 'insecta-metarhizium', species: 'Metarhizium anisopliae', image: 'metarhizium-1l',
      title: 'Actúa donde se esconde la plaga.',
      description: 'Infecta por contacto a los insectos objetivo. Un manejo dirigido al picudo negro del banano y al salivazo de la caña, con cobertura en sus zonas de actividad.',
      targets: ['Picudo negro del banano', 'Salivazo de la caña'],
      type: 'Bioinsecticida fúngico', formats: '1 litro',
      ph: '5,5–7,0', formulation: 'Suspensión líquida',
      sheet: 'fichas-tecnicas/galyon_insecta_metarhizium_anisopliae.pdf',
      art: ['raices', 'raices']
    }]
  };

  const lineNames = {tricho: 'TRICHO', bact: 'BACT', insecta: 'INSECTA'};
  const lineTabs = Array.from(explorer.querySelectorAll('[data-explorer-line]'));
  const selector = document.getElementById('explorer-formulations');
  const status = document.getElementById('explorer-status');
  const add = document.getElementById('explorer-add');
  const memories = {tricho: 0, bact: 0, insecta: 0};
  let activeLine = 'tricho';
  let active = formulations.tricho[0];
  let addTimer;

  function showFormulation(index) {
    active = formulations[activeLine][index];
    const product = PRODUCTS[active.sku];
    explorer.dataset.productSku = active.sku;
    memories[activeLine] = index;
    selector.querySelectorAll('button').forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
    document.getElementById('explorer-line-name').textContent = 'GALYON ' + lineNames[activeLine];
    document.getElementById('explorer-species').textContent = active.species;
    document.getElementById('explorer-title').textContent = active.title;
    document.getElementById('explorer-description').textContent = active.description;
    const targets = document.getElementById('explorer-targets');
    targets.replaceChildren(...active.targets.map(text => {
      const li = document.createElement('li'); li.textContent = text; return li;
    }));
    const bottle = document.getElementById('explorer-bottle');
    bottle.src = active.imageUrl || 'assets/refresh/' + active.image + '.webp';
    bottle.alt = product.name + ' · ' + product.sizeLabel;
    document.getElementById('explorer-price-value').textContent = money(product.unit);
    document.getElementById('explorer-price-unit').textContent = '/ ' + product.sizeLabel;
    active.art.forEach((name, i) => {
      document.getElementById('explorer-art-' + (i + 1)).src = 'assets/refresh/' + name + '.webp';
    });
    document.getElementById('explorer-consult').href = 'https://wa.me/593968933445?text=' + encodeURIComponent('Hola, GALYON. Quisiera consultar por ' + product.name + ' (' + product.sizeLabel + ') para mi cultivo.');
    document.getElementById('explorer-fact-type').textContent = active.type;
    document.getElementById('explorer-fact-species').textContent = active.species;
    document.getElementById('explorer-fact-formats').textContent = active.formats;
    document.getElementById('explorer-fact-ph-row').hidden = !active.ph;
    document.getElementById('explorer-fact-ph').textContent = active.ph || '';
    document.getElementById('explorer-fact-formulation-row').hidden = !active.formulation;
    document.getElementById('explorer-fact-formulation').textContent = active.formulation || '';
    document.getElementById('explorer-fact-sheet-row').hidden = !active.sheet;
    document.getElementById('explorer-fact-sheet').href = active.sheet || '#lineas';
    clearTimeout(addTimer);
    add.disabled = !isAvailable(active.sku);
    add.textContent = add.disabled ? 'Sin existencias' : 'Añadir a mi pedido';
    add.setAttribute('aria-label', add.disabled ? product.name + ': sin existencias' : 'Añadir ' + product.sizeLabel + ' de ' + product.name + ' al pedido');
    status.textContent = product.name + ' · ' + product.sizeLabel + (add.disabled ? ' · Sin existencias' : '');
  }

  function showLine(line) {
    activeLine = line;
    explorer.dataset.line = line;
    selector.setAttribute('aria-label', line === 'tricho' ? 'Elige una presentación' : 'Elige un microorganismo');
    document.getElementById('explorer-panel').setAttribute('aria-labelledby', 'explorer-tab-' + line);
    lineTabs.forEach(tab => {
      const selected = tab.dataset.explorerLine === line;
      tab.setAttribute('aria-selected', String(selected)); tab.tabIndex = selected ? 0 : -1;
    });
    selector.replaceChildren(...formulations[line].map((formulation, index) => {
      const button = document.createElement('button');
      button.type = 'button'; button.textContent = formulation.label || formulation.species;
      button.addEventListener('click', () => showFormulation(index));
      return button;
    }));
    showFormulation(memories[line]);
  }

  lineTabs.forEach((tab, index) => {
    tab.addEventListener('click', () => showLine(tab.dataset.explorerLine));
    tab.addEventListener('keydown', event => {
      let next;
      if (event.key === 'ArrowRight') next = (index + 1) % lineTabs.length;
      else if (event.key === 'ArrowLeft') next = (index + lineTabs.length - 1) % lineTabs.length;
      else if (event.key === 'Home') next = 0;
      else if (event.key === 'End') next = lineTabs.length - 1;
      else return;
      event.preventDefault();
      showLine(lineTabs[next].dataset.explorerLine); lineTabs[next].focus();
    });
  });

  add.addEventListener('click', () => {
    if(!isAvailable(active.sku))return;
    change(active.sku, 1);
    toast(PRODUCTS[active.sku].name + ' añadido a tu pedido');
    add.textContent = 'Añadido a tu pedido';
    clearTimeout(addTimer);
    addTimer = setTimeout(() => { add.textContent = 'Añadir a mi pedido'; }, 1400);
  });

  showLine('tricho');
})();
