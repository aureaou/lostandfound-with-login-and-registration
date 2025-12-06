let map
let itemMarkers=[]
let facultyMarkers=[]
let lastClickedPosition=null
let localUserId=null

// Check authentication on page load
window.addEventListener('load',async()=>{
  const userId=localStorage.getItem('dorsu_user_id')
  
  // If not logged in, redirect to login
  if(!userId || !userId.startsWith('user_')){
    window.location.href='login.html'
    return
  }
  
  // User is logged in, initialize the app
  localUserId=userId
  initMap()
  await loadFaculties()
  bindFilters()
  bindForm()
  bindNav()
  bindActions()
  await loadItems()
  await loadRecentItems()
  setupProfileButton()
})

function initMap(){
  map=L.map('map').setView([6.9302,126.2411],16)
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{
    attribution:'&copy; OpenStreetMap contributors'
  }).addTo(map)
  map.on('click',e=>{lastClickedPosition=e.latlng;document.getElementById('lat').value=e.latlng.lat;document.getElementById('lng').value=e.latlng.lng})
}

async function fetchJSON(url){
  const r=await fetch(url)
  return r.json()
}

function clearMarkers(arr){arr.forEach(m=>map.removeLayer(m));arr.length=0}

function renderList(items){const list=document.getElementById('list');list.innerHTML='';items.forEach(it=>{const d=document.createElement('div');d.className='item';d.innerHTML=`<strong>${it.title}</strong> ${it.category} ${it.status}`;list.appendChild(d)})}

async function loadFaculties(){
  const faculties=await fetchJSON('api/faculties')
  const sel=document.getElementById('faculty');sel.innerHTML='<option value="">All Faculties</option>'
  const sel2=document.getElementById('facultySelect');sel2.innerHTML=''
  faculties.forEach(f=>{
    const o=document.createElement('option');o.value=f.id;o.text=f.name;sel.appendChild(o)
    const o2=document.createElement('option');o2.value=f.id;o2.text=f.name;sel2.appendChild(o2)
    const m=L.marker([parseFloat(f.latitude),parseFloat(f.longitude)],{title:f.code}).addTo(map)
    m.bindPopup(`<strong>${f.code}</strong><br>${f.name}`)
    facultyMarkers.push(m)
  })
}

async function loadItems(){
  const params=new URLSearchParams()
  const q=document.getElementById('q').value.trim();if(q)params.set('q',q)
  const cat=document.getElementById('category').value.trim();if(cat)params.set('category',cat)
  const fac=document.getElementById('faculty').value; if(fac)params.set('faculty_id',fac)
  const status=document.getElementById('status').value; if(status)params.set('status',status)
  const items=await fetchJSON('api/items?'+params.toString())
  renderList(items)
  const markers=await fetchJSON('api/items/map?'+params.toString())
  clearMarkers(itemMarkers)
  markers.forEach(it=>{
    const m=L.marker([it.latitude,it.longitude],{title:it.title}).addTo(map)
    m.bindPopup(`<strong>${it.title}</strong><br>${it.category} • ${it.status}`)
    itemMarkers.push(m)
  })
}

function bindFilters(){document.getElementById('applyFilters').addEventListener('click',loadItems)}

function bindForm(){
  document.getElementById('useLocation').addEventListener('click',()=>{if(lastClickedPosition){document.getElementById('lat').value=lastClickedPosition.lat;document.getElementById('lng').value=lastClickedPosition.lng}})
  const form=document.getElementById('reportForm')
  form.addEventListener('submit',async e=>{
    e.preventDefault()
    const fd=new FormData(form)
    fd.append('reporter_id',localUserId)
    const r=await fetch('api/items',{method:'POST',body:fd})
    if(r.ok){form.reset();loadItems();loadRecentItems();loadMyItems()}
  })
}

function bindNav(){
  const lost=document.getElementById('lostView')
  const report=document.getElementById('reportView')
  const found=document.getElementById('foundView')
  const my=document.getElementById('myView')
  const btnLost=document.getElementById('navLost')
  const btnFound=document.getElementById('navFound')
  const btnReport=document.getElementById('navReport')
  const btnMy=document.getElementById('navMy')
  btnLost.addEventListener('click',()=>{btnLost.classList.add('active');btnReport.classList.remove('active');
    btnFound.classList.remove('active');btnMy.classList.remove('active');
    lost.classList.remove('hidden');found.classList.add('hidden');report.classList.add('hidden');my.classList.add('hidden')})
  btnFound.addEventListener('click',()=>{btnFound.classList.add('active');btnLost.classList.remove('active');
    btnReport.classList.remove('active');btnMy.classList.remove('active');
    lost.classList.add('hidden');found.classList.remove('hidden');report.classList.add('hidden');my.classList.add('hidden');loadFoundItems()})
  btnReport.addEventListener('click',()=>{btnReport.classList.add('active');btnLost.classList.remove('active');
    btnFound.classList.remove('active');btnMy.classList.remove('active');
    lost.classList.add('hidden');found.classList.add('hidden');report.classList.remove('hidden');my.classList.add('hidden')})
  btnMy.addEventListener('click',()=>{btnMy.classList.add('active');btnLost.classList.remove('active');
    btnFound.classList.remove('active');btnReport.classList.remove('active');
    lost.classList.add('hidden');found.classList.add('hidden');report.classList.add('hidden');my.classList.remove('hidden');loadMyItems()})
}

function bindActions(){
  const rf=document.getElementById('refreshFound'); if(rf) rf.addEventListener('click',loadFoundItems)
  const rm=document.getElementById('refreshMy'); if(rm) rm.addEventListener('click',loadMyItems)
}

async function loadRecentItems(){
  const items=await fetchJSON('api/items')
  const grid=document.getElementById('recentGrid');grid.innerHTML=''
  items.slice(0,8).forEach(it=>{grid.appendChild(card(it))})
}

async function loadFoundItems(){
  const items=await fetchJSON('api/items?status=found')
  const grid=document.getElementById('foundGrid');grid.innerHTML=''
  items.forEach(it=>{grid.appendChild(card(it))})
}

async function loadMyItems(){
  const items=await fetchJSON('api/items?reporter_id='+encodeURIComponent(localUserId))
  const grid=document.getElementById('myGrid');grid.innerHTML=''
  items.forEach(it=>{grid.appendChild(card(it))})
}

function card(it){
  const d=document.createElement('div');d.className='card'
  if(it.cover_url){const img=document.createElement('img');img.src=it.cover_url;d.appendChild(img)}
  const body=document.createElement('div');body.className='card-body'
  const h=document.createElement('div');h.innerHTML=`<strong>${it.title}</strong> <span class="badge ${it.status}">${it.status}</span>`
  const p=document.createElement('div');p.textContent=it.category
  body.appendChild(h);body.appendChild(p);d.appendChild(body)
  return d
}

function setupProfileButton(){
  const btn=document.getElementById('profileBtn')
  if(btn){
    btn.addEventListener('click',()=>{
      // Show a simple menu with logout option
      const menu=document.createElement('div')
      menu.className='profile-menu'
      menu.innerHTML='<button class="logout-btn">Logout</button>'
      
      // Position the menu
      const rect=btn.getBoundingClientRect()
      menu.style.position='fixed'
      menu.style.top=(rect.bottom+10)+'px'
      menu.style.right='20px'
      menu.style.zIndex='1000'
      
      document.body.appendChild(menu)
      
      menu.querySelector('.logout-btn').addEventListener('click',()=>{
        localStorage.removeItem('dorsu_user_id')
        window.location.href='login.html'
      })
      
      // Close menu when clicking outside
      document.addEventListener('click',(e)=>{
        if(e.target!==btn && !menu.contains(e.target)){
          menu.remove()
        }
      })
    })
  }
}
