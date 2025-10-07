   const queue = [];             
   const historyList = [];       
   let delivering = false;       
   
   const addBtn = document.getElementById('addBtn');
   const deliverBtn = document.getElementById('deliverBtn');
   const queueListEl = document.getElementById('queueList');
   const queueCountEl = document.getElementById('queueCount');
   const historyListEl = document.getElementById('historyList');
   const statusEl = document.getElementById('status');
   const etaEl = document.getElementById('eta');
   const truckEl = document.getElementById('truck');


   const modalAdd = document.getElementById('modalAdd');
   const modalDeliver = document.getElementById('modalDeliver');
   const deliverMsgEl = document.getElementById('deliverMessage');
   function showModal(el){ if(!el) return; el.classList.add('show'); el.setAttribute('aria-hidden','false'); }
   function hideModal(el){ if(!el) return; el.classList.remove('show'); el.setAttribute('aria-hidden','true'); }

   [modalAdd, modalDeliver].forEach(el => {
     if(!el) return;
     el.addEventListener('click', (e)=>{ if(e.target === el) hideModal(el); });
   });
   document.addEventListener('keydown', (e)=>{
     if(e.key === 'Escape'){ hideModal(modalAdd); hideModal(modalDeliver); }
   });
   
   const id = () => Math.random().toString(36).slice(2, 9);
   const fmtTime = (d = new Date()) =>
     d.toLocaleString('pt-BR', { hour12: false });
   
   async function fetchRecipient(){
     const url = 'https://randomuser.me/api/?nat=br,us,gb,fr,de';
     const resp = await fetch(url);
     if(!resp.ok) throw new Error('Falha ao buscar destinatário');
     const data = await resp.json();
     const u = data.results[0];
     return {
       nome: `${capitalize(u.name.first)} ${capitalize(u.name.last)}`,
       endereco: `${u.location.street.name}, ${u.location.street.number}`,
       cidade: u.location.city,
       pais: u.location.country
     };
   }
   
   function capitalize(s){ return s ? s[0].toUpperCase() + s.slice(1) : s; }
   
   async function addPackage(){
     try{
       showModal(modalAdd);
       setTimeout(()=> hideModal(modalAdd), 3000);

       toggleButtons(true);
       setStatus('Gerando pacote… buscando destinatário na API.');
       const destinatario = await fetchRecipient();
   
       const pacote = {
         id: id(),
         ...destinatario,
         criadoEm: new Date()
       };
   
       queue.push(pacote); 
       updateQueueUI();
       setStatus('Pacote adicionado à fila.');
     }catch(err){
       console.error(err);
       setStatus('Não foi possível adicionar o pacote. Tente novamente.', 'error');
     }finally{
       toggleButtons(false);
     }
   }
   
   async function deliverNext(){
     if(delivering) return;
     if(queue.length === 0){
       setStatus('Não há pacotes na fila para entregar.');
       shake(queueListEl);
       return;
     }
   
     delivering = true;
     toggleButtons(true);
   
     const delayMs = 7000;
     const messages = [
       'Saiu para entrega',
       'Próxima parada se aproximando',
       'Pacote entregue'
     ];
     const steps = [0, 2500, 5000];

   

     showModal(modalDeliver);
     if(deliverMsgEl){ deliverMsgEl.textContent = messages[0]; }
     const timers = steps.map((t,i)=> setTimeout(()=>{
       if(deliverMsgEl){ deliverMsgEl.textContent = messages[i]; }
     }, t));
   
     setStatus('Saiu para entrega…');
     setETA('Tempo estimado: ~7s');
   
     await sleep(delayMs);
   
     const entregue = queue.shift();
     updateQueueUI();
   
     // Registro no histórico
     const registro = {
       ...entregue,
       entregueEm: new Date()
     };
     historyList.unshift(registro); 
     updateHistoryUI();
   
     setETA('');
     setStatus(`Entregue para ${entregue.nome} — ${entregue.cidade}, ${entregue.pais} ✅`, 'ok');
     hideModal(modalDeliver);
   
     delivering = false;
     toggleButtons(false);
   }
   
   function sleep(ms){ return new Promise(r => setTimeout(r, ms)); }
   
   function updateQueueUI(){
     queueCountEl.textContent = `${queue.length} na fila`;
     queueListEl.innerHTML = '';
   
     queue.forEach((p, idx) => {
       const li = document.createElement('li');
       const title = document.createElement('div');
       title.className = 'title';
       title.textContent = `#${idx+1} • ${p.nome}`;
   
       const meta = document.createElement('div');
       meta.className = 'meta';
       meta.innerHTML = `
         <span>${p.endereco}</span>
         <span>• ${p.cidade}, ${p.pais}</span>
         <span>• criado em ${fmtTime(p.criadoEm)}</span>
       `;
   
       li.appendChild(title);
       li.appendChild(meta);
       queueListEl.appendChild(li);
     });
   }
   
   function updateHistoryUI(){
     historyListEl.innerHTML = '';
     historyList.forEach((h, i) => {
       const li = document.createElement('li');
       li.className = 'success';
       const title = document.createElement('div');
       title.className = 'title';
       title.textContent = `Entrega #${historyList.length - i} — ${h.nome}`;
   
       const meta = document.createElement('div');
       meta.className = 'meta';
       meta.innerHTML = `
         <span>${h.endereco}</span>
         <span>• ${h.cidade}, ${h.pais}</span>
         <span>• entregue em ${fmtTime(h.entregueEm)}</span>
       `;
   
       const stamp = document.createElement('div');
       stamp.className = 'stamp';
       stamp.textContent = `ID do pacote: ${h.id}`;
   
       li.appendChild(title);
       li.appendChild(meta);
       li.appendChild(stamp);
       historyListEl.appendChild(li);
     });
   }
   
   function setStatus(msg, type){
     if(!statusEl) return;
     statusEl.textContent = msg;
     statusEl.style.color = type === 'ok' ? 'var(--ok)'
                        : type === 'error' ? 'var(--danger)'
                        : 'var(--text)';
   }
   
   function setETA(msg){ if(etaEl){ etaEl.textContent = msg; } }
   
   function toggleButtons(disabled){
     addBtn.disabled = disabled;
     deliverBtn.disabled = disabled;
   }
   
   function shake(el){
     el.animate([
       { transform:'translateX(0)' },
       { transform:'translateX(-6px)' },
       { transform:'translateX(6px)' },
       { transform:'translateX(0)' },
     ], { duration: 300, iterations: 1 });
   }
   
   // Listeners
   addBtn.addEventListener('click', addPackage);
   deliverBtn.addEventListener('click', deliverNext);
   
   // Estado inicial
   updateQueueUI();
   updateHistoryUI();
   setStatus('Nenhuma entrega em andamento.');