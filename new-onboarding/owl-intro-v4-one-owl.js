(() => {
  'use strict';
  // Independent V4 copy from the editable Pen workspace (LtXOy/xBtB8).
  // Keep the workspace and original pink plush cutout; V4 stays untouched.
  const prefix = 'intro-v4-one-owl';
  const fill = name => `url(#${prefix}-${name})`;
  const messages = [
    {y:61.086, avatar:'#FFE0F1', fill:'#F8D1EB', width:137.444, text:'Let’s get the plan ready.'},
    {y:105.573, avatar:'#DCE6FF', fill:'#C4D4FF', width:122.172, text:'I found the latest numbers.'},
    {y:150.059, avatar:'#DCF3E5', fill:'#C8ECD9', width:141.427, text:'Everything is in one place.'},
  ];
  const columns = [
    {x:219.113,y:114.204,height:15.935,color:'#B891ED'},
    {x:243.016,y:104.909,height:25.231,color:'#A268E1'},
    {x:266.919,y:108.892,height:21.247,color:'#9B57DA'},
    {x:290.823,y:92.293,height:37.847,color:'#8A43D1'},
    {x:314.726,y:84.989,height:45.151,color:'#7C36CC'},
    {x:338.629,y:77.685,height:52.454,color:'#6F2BC4'},
  ];
  const tasks = [
    {y:152.715,fill:'#DED3FB',text:'Research is ready'},
    {y:171.970,fill:'#DDF1E1',text:'Plan is coming together'},
    {y:191.226,fill:'#F9D8EB',text:'Your next step, simplified'},
  ];

  window.OwlIntroScreens ||= {};
  window.OwlIntroScreens['v4-one-owl'] = `
    <div class="owl-intro-content owl-intro-pen-content owl-intro-pen-v4">
      <svg class="owl-intro-hero" viewBox="0 0 741 404.5" width="1482" height="809" role="img" aria-labelledby="${prefix}-title" style="font-family:Inter,system-ui,sans-serif">
        <title id="${prefix}-title">One pink plush Owl beside a shared workspace with chats, insights, and tasks</title>
        <defs>
          <filter id="${prefix}-ground-shadow" x="-20%" y="-160%" width="140%" height="420%"><feGaussianBlur stdDeviation="8.3"/></filter>
          <filter id="${prefix}-contact-shadow" x="-30%" y="-200%" width="160%" height="500%"><feGaussianBlur stdDeviation="5.312"/></filter>
          <filter id="${prefix}-window-shadow" x="-20%" y="-25%" width="140%" height="160%"><feDropShadow dx="0" dy="8.632" stdDeviation="7.968" flood-color="#8C6EB1" flood-opacity=".302"/></filter>
          <clipPath id="${prefix}-pink-join"><path d="M175 210l41 0q13 4 17 15 9 22-2 42-11 23-34 28l-22-15z" transform="scale(.6639784946)"/></clipPath>
        </defs>
        <ellipse cx="374.152" cy="340.289" rx="313.730" ry="18.259" fill="#A47EC2" opacity=".349" filter="${fill('ground-shadow')}"/>
        <ellipse cx="97.605" cy="339.957" rx="76.358" ry="7.968" fill="#84436B" opacity=".502" filter="${fill('contact-shadow')}"/>
        <g transform="translate(171.306 108.892) rotate(3 197.866 119.848)">
          <rect width="395.731" height="239.696" rx="14.608" fill="#FFFFFF" fill-opacity=".969" stroke="#FFFFFF" stroke-width="2.656" filter="${fill('window-shadow')}"/>
          <rect width="395.731" height="23.903" rx="13.280" fill="#F7F5FA"/>
          ${['#FC6C76','#F6CE55','#7AC888'].map((color,index) => `<circle cx="${15.2715 + index * 11.9516}" cy="11.952" r="3.320" fill="${color}"/>`).join('')}
          <rect x="193.882" y="27.887" width=".664" height="198.530" fill="#D9D0ED"/>
          <g fill="#171426" dominant-baseline="hanging">
            <text x="13.280" y="35.191" font-size="8.300" font-weight="600">Chats</text>
            <text x="205.833" y="35.855" font-size="9.296" font-weight="600">Domains</text>
            <text x="205.833" y="50.462" font-size="7.304">Everything you need, together.</text>
          </g>
          ${messages.map(message => `<circle cx="19.920" cy="${message.y + 6.6398}" r="6.640" fill="${message.avatar}"/>
            <rect x="33.199" y="${message.y}" width="${message.width}" height="24.567" rx="8.632" fill="${message.fill}"/>
            <text x="40.503" y="${message.y + 7.3038}" fill="#171426" font-size="7.304" dominant-baseline="hanging">${message.text}</text>`).join('')}
          <rect x="10.624" y="201.849" width="171.306" height="25.231" rx="11.952" fill="#FFFFFF"/>
          <path d="M23.903 208.489v10.624m-5.312-5.312h10.624" fill="none" stroke="#A09AAE" stroke-width=".885" stroke-linecap="round"/>
          <text x="35.191" y="209.153" fill="#78639E" font-size="7.304" dominant-baseline="hanging">Ask your owls anything</text>
          <circle cx="166.327" cy="214.797" r="7.636" fill="#F4BDE3"/>
          <path d="M166.327 219.113v-8.632m-3.453 3.453 3.453-3.453 3.453 3.453" fill="none" stroke="#FFFFFF" stroke-width=".719" stroke-linecap="round" stroke-linejoin="round"/>
          <rect x="205.833" y="67.726" width="176.618" height="73.038" rx="6.640" fill="#E8DEFB"/>
          ${columns.map(column => `<rect x="${column.x}" y="${column.y}" width="13.280" height="${column.height}" rx="2.656" fill="${column.color}"/>`).join('')}
          ${tasks.map(task => `<circle cx="211.145" cy="${task.y + 4.6478}" r="4.648" fill="${task.fill}"/>
            <text x="223.097" y="${task.y + .664}" fill="#171426" font-size="7.304" dominant-baseline="hanging">${task.text}</text>`).join('')}
        </g>
        <g fill="#EB6FBB">
          <rect x="54.446" y="140.099" width="5.312" height="17.263" rx="2.656" transform="rotate(-30 57.102 148.731)"/>
          <rect x="69.054" y="120.180" width="5.312" height="17.263" rx="2.656" transform="rotate(-58 71.710 128.812)"/>
        </g>
        <g transform="translate(11.581 146.314)">
          <!-- Preserve the original editable lower-join patch beneath the cutout. -->
          <g clip-path="${fill('pink-join')}"><use href="#${prefix}-pink-art" transform="translate(-41.831 -2.023) scale(1.35 1)"/></g>
          <image id="${prefix}-pink-art" data-v4-single-owl="" href="assets/intro-v4-one-owl/pink-plush.png" width="180.942" height="202.258" preserveAspectRatio="xMidYMid meet"/>
        </g>
      </svg>
      <h1 id="intro-title" tabindex="-1">Introduce Your AI Teammate Owls</h1>
      <p class="owl-intro-description">We are shipping with wisdom which is overlooking everything that is important to you.</p>
      <a class="owl-intro-continue" data-intro-continue href="?version=grok-style&amp;introVersion=v4-one-owl&amp;step=connections">Get started</a>
    </div>`;
})();
