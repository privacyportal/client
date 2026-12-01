<script>
  export let el;
  export let dimension = '34';
  export let color = undefined;
  export let opacity = '0';
  export let animated = undefined;
  export let blueprint = undefined;
  export let portal = undefined;
</script>

<svg
  on:click|preventDefault
  bind:this={el}
  width={dimension}
  height={dimension}
  viewBox="0 0 4167 4167"
  version="1.1"
  xmlns="http://www.w3.org/2000/svg"
  xml:space="preserve"
  style="fill-rule:evenodd;clip-rule:evenodd;stroke-linejoin:round;stroke-miterlimit:2;"
  class:animated
  class:blueprint
>
  {#if blueprint}
    <defs>
      <linearGradient id="BlueprintGradient" x1="0" x2="0" y1="0" y2="1">
        <stop offset="0%" stop-color="#76a7e9" />
        <stop offset="100%" stop-color="#486cd8" />
      </linearGradient>
    </defs>
  {/if}
  <g>
    <path
      id="bg"
      d="M4166.15,931.968c0,-514.367 -417.591,-931.968 -931.967,-931.968l-2302.21,0c-514.367,0 -931.968,417.601 -931.968,931.968l-0,2302.21c-0,514.376 417.601,931.967 931.968,931.967l2302.21,0c514.376,0 931.967,-417.591 931.967,-931.967l0,-2302.21Z"
      style="fill:{color};fill-opacity:{opacity};"
    />
    <path
      id="ring-1"
      d="M4166.15,931.968c0,-514.367 -417.591,-931.968 -931.967,-931.968l-2302.21,0c-514.367,0 -931.968,417.601 -931.968,931.968l-0,2302.21c-0,514.376 417.601,931.967 931.968,931.967l2302.21,0c514.376,0 931.967,-417.591 931.967,-931.967l0,-2302.21Zm-227.836,60.373c-0,-421.943 -342.568,-764.505 -764.505,-764.505l-1888.54,0c-421.943,0 -764.504,342.562 -764.504,764.505l-0,1888.54c-0,421.936 342.561,764.505 764.504,764.505l1888.54,-0c421.937,-0 764.505,-342.569 764.505,-764.505l-0,-1888.54Z"
      style="fill:#fff;"
    />
    <path
      id="ring-2"
      d="M3938.31,992.341c-0,-421.943 -342.568,-764.505 -764.505,-764.505l-1888.54,0c-421.943,0 -764.504,342.562 -764.504,764.505l-0,1888.54c-0,421.936 342.561,764.505 764.504,764.505l1888.54,-0c421.937,-0 764.505,-342.569 764.505,-764.505l-0,-1888.54Zm-227.836,67.654c-0,-333.536 -270.8,-604.322 -604.323,-604.322l-1492.84,-0c-333.536,-0 -604.323,270.786 -604.323,604.322l0,1492.84c0,333.536 270.787,604.323 604.323,604.323l1492.84,-0c333.523,-0 604.323,-270.787 604.323,-604.323l-0,-1492.84Z"
      style="fill:#fff;stroke:#fff;stroke-width:1px;"
    />
    <path
      id="ring-3"
      d="M3710.48,1060c-0,-333.536 -270.8,-604.322 -604.323,-604.322l-1492.84,-0c-333.536,-0 -604.323,270.786 -604.323,604.322l0,1492.84c0,333.536 270.787,604.323 604.323,604.323l1492.84,-0c333.523,-0 604.323,-270.787 604.323,-604.323l-0,-1492.84Z
         m-227.837,69.11c0,-245.93 -199.682,-445.596 -445.595,-445.596l-1100.85,-0c-245.933,-0 -445.599,199.666 -445.599,445.596l0,1100.75c0,245.93 199.666,445.596 445.599,445.596l1100.85,-0c245.913,-0 445.595,-199.666 445.595,-445.596l0,-1100.75Z"
      style="fill:#fff;"
    />
    <path
      id="ring-3-inner"
      d="M3482.643,1129.11c0,-245.93 -199.682,-445.596 -445.595,-445.596l-1100.85,-0c-245.933,-0 -445.599,199.666 -445.599,445.596l0,1100.75c0,245.93 199.666,445.596 445.599,445.596l1100.85,-0c245.913,-0 445.595,-199.666 445.595,-445.596l0,-1100.75Z"
      style="fill-opacity:0;stroke:#fff;stroke-width:1px;"
    />
    <!-- P sign -->
    <path
      id="text"
      class:portal
      d="M1653.85,2700.16c113.564,0.117 215.465,0.098 274.839,-0.042c389.376,-0.908 556.057,-17.752 719.559,-143.358c188.509,-144.822 264.805,-342.584 264.805,-580.299c-0,-237.949 -66.893,-443.636 -260.391,-593.605c-168.391,-130.504 -363.637,-126.67 -706.091,-128.568c-75.921,-0.423 -181.192,-1.142 -292.721,-1.184l-450.204,-0l-0,2323.08l450.204,0l0,-876.027Zm0,-1053.97l0,659.326c105.091,0.238 249.494,0.351 308.624,-0.576c182.103,-2.848 290.602,-20.154 353.846,-67.27c96.857,-72.156 133.408,-153.422 133.408,-261.817c0,-108.502 -37.733,-196.6 -133.645,-264.827c-77.966,-55.465 -180.899,-62.958 -344.756,-64.474c-77.467,-0.72 -216.675,-0.59 -317.477,-0.362Z"
      style="fill:#fff;"
    />
  </g>
</svg>

<style>
  svg {
    --ring-1-fill-extra-opacity: 0;
    --ring-2-fill-extra-opacity: 0;
    --ring-2-stroke-extra-opacity: 0;
    --ring-3-fill-extra-opacity: 0;
  }

  path#bg {
    transition: 0.5s;
  }

  path#ring-1 {
    fill-opacity: calc(0.4 + var(--ring-1-fill-extra-opacity));
  }

  path#ring-2 {
    fill-opacity: calc(0.25 + var(--ring-2-fill-extra-opacity));
    stroke-opacity: calc(0.32 + var(--ring-2-stroke-extra-opacity));
  }

  path#ring-3 {
    fill-opacity: calc(0.15 + var(--ring-3-fill-extra-opacity));
  }

  path#text.portal {
    opacity: 0;
  }

  svg.animated {
    animation-name: loading;
    animation-duration: 1s;
    animation-iteration-count: infinite;
    animation-timing-function: linear;
  }

  @keyframes loading {
    0% {
      --ring-1-fill-extra-opacity: 0;
      --ring-2-fill-extra-opacity: 0;
      --ring-2-stroke-extra-opacity: 0;
      --ring-3-fill-extra-opacity: 0;
    }
    20% {
      --ring-1-fill-extra-opacity: -0.05;
      --ring-2-fill-extra-opacity: -0.02;
      --ring-2-stroke-extra-opacity: 0;
      --ring-3-fill-extra-opacity: 0;
    }
    35% {
      --ring-1-fill-extra-opacity: 0.02;
      --ring-2-fill-extra-opacity: -0.05;
      --ring-2-stroke-extra-opacity: -0.02;
      --ring-3-fill-extra-opacity: 0;
    }
    45% {
      --ring-1-fill-extra-opacity: 0;
      --ring-2-fill-extra-opacity: -0.02;
      --ring-2-stroke-extra-opacity: -0.05;
      --ring-3-fill-extra-opacity: -0.02;
    }
    60% {
      --ring-1-fill-extra-opacity: 0;
      --ring-2-fill-extra-opacity: 0;
      --ring-2-stroke-extra-opacity: -0.02;
      --ring-3-fill-extra-opacity: -0.05;
    }
    80% {
      --ring-1-fill-extra-opacity: 0;
      --ring-2-fill-extra-opacity: 0;
      --ring-2-stroke-extra-opacity: 0;
      --ring-3-fill-extra-opacity: 0;
    }
  }

  svg.blueprint path#bg {
    fill: url(#BlueprintGradient) !important;
  }

  svg.blueprint path#text {
    fill-opacity: 0;
    stroke-opacity: 0;
  }

  svg.blueprint path#ring-1 {
    fill-opacity: 0;
  }

  svg.blueprint path#ring-2 {
    fill-opacity: 0;
    stroke-opacity: 0.5;
    stroke-width: 50px !important;
  }

  svg.blueprint path#ring-3 {
    fill-opacity: 0;
  }

  svg.blueprint path#ring-3-inner {
    fill-opacity: 0;
    stroke-opacity: 0.5;
    stroke-width: 50px !important;
  }
</style>
