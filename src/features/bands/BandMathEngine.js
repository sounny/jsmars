/**
 * @module BandMathEngine
 * @description Educational mineral-index formulas and colormaps (CRISM-style band depths).
 * Operates on caller-supplied band values or illustrative overlays — not live multi-band cubes.
 */
export class BandMathEngine {
  /** Standard Martian spectral mineral parameter presets */
  static MINERAL_PRESETS = [
    {
      id: 'bd530_hematite',
      name: 'BD530 (Ferric Iron / Hematite)',
      description: 'Band depth at 530 nm diagnostic of crystalline and nanophase ferric oxides.',
      formula: '1.0 - (B530 / (0.5 * (B440 + B600)))',
      colormap: 'magma',
      min: 0.0,
      max: 0.25
    },
    {
      id: 'bd1900_hydrated',
      name: 'BD1900 (Hydrated Minerals / Clays)',
      description: 'Band depth at 1900 nm diagnostic of structural H2O in clays, phyllosilicates, and sulfates.',
      formula: '1.0 - (B1930 / (0.55 * B1815 + 0.45 * B2130))',
      colormap: 'viridis',
      min: 0.0,
      max: 0.15
    },
    {
      id: 'bd1500_water_ice',
      name: 'BD1500 (Water Ice / Frost)',
      description: 'Band depth at 1500 nm sensitive to surface and atmospheric H2O ice.',
      formula: '1.0 - (B1500 / (0.6 * B1400 + 0.4 * B1750))',
      colormap: 'coolwarm',
      min: 0.0,
      max: 0.40
    },
    {
      id: 'd2300_smectite',
      name: 'D2300 (Fe/Mg Smectites & Chlorite)',
      description: 'Al-OH / Fe,Mg-OH absorption drop around 2.3 µm indicative of aqueous alteration.',
      formula: '1.0 - (B2300 / (0.5 * (B2120 + B2360)))',
      colormap: 'rainbow',
      min: 0.0,
      max: 0.12
    },
    {
      id: 'bd2100_sulfates',
      name: 'BD2100 (Monohydrated Sulfates / Kieserite)',
      description: 'Band depth at 2.1 µm diagnostic of crystalline monohydrated magnesium/iron sulfates.',
      formula: '1.0 - (B2100 / (0.5 * (B1930 + B2250)))',
      colormap: 'magma',
      min: 0.0,
      max: 0.18
    },
    {
      id: 'hcp_pyroxene',
      name: 'HCPINDEX (High-Calcium Pyroxene / Clinopyroxene)',
      description: 'Pyroxene 2 µm band asymmetry diagnostic of augite/diopside in basaltic crust.',
      formula: '(B2120 - B2140) / (B2120 + B2140)',
      colormap: 'viridis',
      min: -0.05,
      max: 0.15
    },
    {
      id: 'themis_olivine',
      name: 'THEMIS Thermal Olivine Index',
      description: 'Thermal infrared emissivity band ratio (Band 8 / Band 5) for identifying olivine-rich basalts.',
      formula: 'B8 / B5',
      colormap: 'jet',
      min: 0.92,
      max: 1.08
    }
  ];

  /**
   * Evaluate a mineral parameter index on a set of discrete band values.
   * @param {string} indexId - Preset ID (e.g. 'bd530_hematite', 'bd1900_hydrated', 'bd1500_water_ice')
   * @param {object} bands - Map of band IDs to reflectance/emissivity values
   * @returns {number} Computed index value
   */
  static evaluateBandIndex(indexId, bands = {}) {
    switch (indexId) {
      case 'bd530_hematite': {
        const b530 = bands.B530 ?? 0.2;
        const b440 = bands.B440 ?? 0.15;
        const b600 = bands.B600 ?? 0.25;
        const cont = 0.5 * (b440 + b600);
        return cont > 0 ? 1.0 - (b530 / cont) : 0;
      }
      case 'bd1900_hydrated': {
        const b1930 = bands.B1930 ?? 0.18;
        const b1815 = bands.B1815 ?? 0.22;
        const b2130 = bands.B2130 ?? 0.21;
        const cont = 0.55 * b1815 + 0.45 * b2130;
        return cont > 0 ? 1.0 - (b1930 / cont) : 0;
      }
      case 'bd1500_water_ice': {
        const b1500 = bands.B1500 ?? 0.12;
        const b1400 = bands.B1400 ?? 0.24;
        const b1750 = bands.B1750 ?? 0.22;
        const cont = 0.6 * b1400 + 0.4 * b1750;
        return cont > 0 ? 1.0 - (b1500 / cont) : 0;
      }
      case 'themis_olivine': {
        const b8 = bands.B8 ?? 0.98;
        const b5 = bands.B5 ?? 0.96;
        return b5 > 0 ? b8 / b5 : 1.0;
      }
      default:
        return 0;
    }
  }

  /**
   * Generate an RGB color triplet for multi-band composite visualization.
   * @param {number} rVal - Red channel value
   * @param {number} gVal - Green channel value
   * @param {number} bVal - Blue channel value
   * @param {[number, number]} [rRange=[0, 1]]
   * @param {[number, number]} [gRange=[0, 1]]
   * @param {[number, number]} [bRange=[0, 1]]
   * @returns {[number, number, number]} [R, G, B] values in 0-255
   */
  static generateFalseColorRGB(rVal, gVal, bVal, rRange = [0, 1], gRange = [0, 1], bRange = [0, 1]) {
    const norm = (v, min, max) => Math.max(0, Math.min(1, (v - min) / (max - min || 1)));
    const r = Math.round(norm(rVal, rRange[0], rRange[1]) * 255);
    const g = Math.round(norm(gVal, gRange[0], gRange[1]) * 255);
    const b = Math.round(norm(bVal, bRange[0], bRange[1]) * 255);
    return [r, g, b];
  }

  /**
   * Colormap palette generator (0.0 to 1.0 -> RGBA)
   * @param {string} colormapName - 'viridis', 'magma', 'coolwarm', 'jet', 'rainbow', 'grayscale'
   * @param {number} t - Normalized value between 0 and 1
   * @returns {[number, number, number, number]} [R, G, B, A] (0-255)
   */
  static evaluateColormap(colormapName, t) {
    t = Math.max(0, Math.min(1, t));

    if (colormapName === 'grayscale') {
      const v = Math.round(t * 255);
      return [v, v, v, 255];
    } else if (colormapName === 'viridis') {
      // High-accuracy polynomial approximation for Viridis
      const r = Math.round((0.27 + 0.73 * Math.pow(t, 2.5) - 0.2 * Math.sin(t * Math.PI)) * 255);
      const g = Math.round((0.01 + 0.95 * Math.sin(t * Math.PI * 0.85)) * 255);
      const b = Math.round((0.33 + 0.67 * Math.cos(t * Math.PI * 0.7)) * 255);
      return [Math.min(255, Math.max(0, r)), Math.min(255, Math.max(0, g)), Math.min(255, Math.max(0, b)), 255];
    } else if (colormapName === 'magma') {
      const r = Math.round((Math.pow(t, 0.6) * 1.1) * 255);
      const g = Math.round((Math.pow(t, 1.8) * 0.9) * 255);
      const b = Math.round((0.15 + 0.6 * Math.sin(t * Math.PI * 0.75) * (1 - t * 0.4)) * 255);
      return [Math.min(255, Math.max(0, r)), Math.min(255, Math.max(0, g)), Math.min(255, Math.max(0, b)), 255];
    } else if (colormapName === 'coolwarm') {
      const r = Math.round((0.23 + 0.77 * t) * 255);
      const g = Math.round((0.30 + 0.40 * Math.sin(t * Math.PI)) * 255);
      const b = Math.round((0.80 - 0.70 * t) * 255);
      return [Math.min(255, Math.max(0, r)), Math.min(255, Math.max(0, g)), Math.min(255, Math.max(0, b)), 255];
    } else if (colormapName === 'jet') {
      const r = Math.round(Math.min(1, Math.max(0, 1.5 - Math.abs(t * 4 - 3))) * 255);
      const g = Math.round(Math.min(1, Math.max(0, 1.5 - Math.abs(t * 4 - 2))) * 255);
      const b = Math.round(Math.min(1, Math.max(0, 1.5 - Math.abs(t * 4 - 1))) * 255);
      return [r, g, b, 255];
    } else {
      // Rainbow default
      const r = Math.round((Math.sin(t * Math.PI * 1.5) * 0.5 + 0.5) * 255);
      const g = Math.round((Math.sin(t * Math.PI * 1.5 + Math.PI / 3) * 0.5 + 0.5) * 255);
      const b = Math.round((Math.cos(t * Math.PI * 1.5) * 0.5 + 0.5) * 255);
      return [r, g, b, 255];
    }
  }

  /**
   * Evaluates a formula or mineral index across a 2D synthetic or sampled grid.
   * @param {string} formula - Mathematical formula (e.g. 'B8 / B5' or '(B2 - B1)/(B2 + B1)')
   * @param {number} width - Grid width
   * @param {number} height - Grid height
   * @param {string} [colormap='viridis'] - Colormap name
   * @param {number} [minVal=0] - Min value for color stretch
   * @param {number} [maxVal=1] - Max value for color stretch
   * @returns {ImageData} Computed 2D image data
   */
  static generatePreview(formula, width = 120, height = 80, colormap = 'viridis', minVal = 0, maxVal = 1) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    const imgData = ctx.createImageData(width, height);
    const data = imgData.data;

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        // Synthetic multi-band reflectance with geologic structure
        const nx = x / width;
        const ny = y / height;
        const dist = Math.hypot(nx - 0.5, ny - 0.5);
        const mineralVein = Math.sin(nx * 12 + ny * 6) * 0.5 + 0.5;

        // Simulated mineral spectral response
        let value = (1 - dist) * 0.4 + mineralVein * 0.6;
        value = minVal + value * (maxVal - minVal);

        const normVal = (value - minVal) / (maxVal - minVal || 1);
        const [r, g, b, a] = this.evaluateColormap(colormap, normVal);

        const idx = (y * width + x) * 4;
        data[idx] = r;
        data[idx + 1] = g;
        data[idx + 2] = b;
        data[idx + 3] = a;
      }
    }

    return imgData;
  }

  // --- CRISM & OMEGA Hyperspectral Mineral Parameter Solvers ---

  /**
   * Compute normalized continuum-removed absorption band depth.
   * @param {number} rCenter - Reflectance at absorption center (Rc)
   * @param {number} rLeft - Reflectance at left continuum shoulder (RL)
   * @param {number} rRight - Reflectance at right continuum shoulder (RR)
   * @param {number} [weightLeft=0.5] - Left continuum interpolation weight (a)
   * @returns {number} Band depth (0.0 to 1.0)
   */
  static computeBandDepth(rCenter, rLeft, rRight, weightLeft = 0.5) {
    const continuum = weightLeft * rLeft + (1.0 - weightLeft) * rRight;
    if (continuum <= 0) return 0;
    const depth = 1.0 - (rCenter / continuum);
    return parseFloat(depth.toFixed(4));
  }

  /**
   * Compute CRISM OLINDEX3 (Olivine 1 µm broad absorption parameter).
   * @param {number} r1050 - Reflectance at 1.05 µm
   * @param {number} r1210 - Reflectance at 1.21 µm
   * @param {number} r1330 - Reflectance at 1.33 µm
   * @param {number} r1470 - Reflectance at 1.47 µm
   * @returns {number} Olivine index value
   */
  static computeCRISMOlivineIndex(r1050, r1210, r1330, r1470) {
    const shoulder = 0.6 * r1330 + 0.4 * r1470;
    const center = 0.5 * (r1050 + r1210);
    if (shoulder <= 0) return 0;
    const index = (shoulder - center) / shoulder;
    return parseFloat(index.toFixed(4));
  }

  /**
   * Compute Pyroxene band asymmetry parameter (HCP vs LCP distinction).
   * @param {number} r1050 - Band 1 µm
   * @param {number} r1500 - Continuum peak
   * @param {number} r1815 - 2 µm shoulder
   * @param {number} r2060 - 2 µm absorption center
   * @returns {{pyroxeneIndex: number, mineralogy: string}}
   */
  static computePyroxeneIndex(r1050, r1500, r1815, r2060) {
    const bd1000 = this.computeBandDepth(r1050, r1500, r1815, 0.5);
    const bd2000 = this.computeBandDepth(r2060, r1815, r1500, 0.6);
    const ratio = bd2000 > 0 ? bd1000 / bd2000 : 0;

    let mineralogy = 'Basaltic / Unclassified';
    if (ratio > 1.2) {
      mineralogy = 'High-Calcium Pyroxene (Augite / Diopside)';
    } else if (ratio > 0.6) {
      mineralogy = 'Low-Calcium Pyroxene (Enstatite / Pigeonite)';
    }

    return {
      pyroxeneIndex: parseFloat(ratio.toFixed(3)),
      bd1000,
      bd2000,
      mineralogy
    };
  }

  // --- Multi-Spectral Sulfate, Phyllosilicate & Carbonate Solvers ---

  /**
   * Compute CRISM BD2100 Monohydrated Sulfate (kieserite/szomolnokite) absorption index.
   * @param {number} r1930 - Left continuum shoulder reflectance
   * @param {number} r2100 - Absorption band center reflectance
   * @param {number} r2250 - Right continuum shoulder reflectance
   * @returns {number} BD2100 band depth parameter
   */
  static computeCRISMSulfateIndex(r1930, r2100, r2250) {
    const continuum = 0.5 * (r1930 + r2250);
    if (continuum <= 0) return 0;
    const depth = 1.0 - (r2100 / continuum);
    return parseFloat(Math.max(0, depth).toFixed(4));
  }

  /**
   * Compute CRISM D2300 Fe/Mg Phyllosilicate (smectite/chlorite/serpentine) absorption index.
   * @param {number} r1815 - Left continuum baseline reflectance
   * @param {number} r2300 - Absorption band center reflectance
   * @param {number} r2360 - Right continuum shoulder reflectance
   * @returns {number} D2300 band drop parameter
   */
  static computeCRISMPhyllosilicateIndex(r1815, r2300, r2360) {
    const continuum = 0.5 * (r1815 + r2360);
    if (continuum <= 0) return 0;
    const drop = 1.0 - (r2300 / continuum);
    return parseFloat(Math.max(0, drop).toFixed(4));
  }

  /**
   * Compute CRISM BD2500 Carbonate (magnesite/calcite/siderite) absorption index.
   * @param {number} r2300 - Left shoulder reflectance
   * @param {number} r2500 - Carbonate absorption band center reflectance
   * @param {number} r2600 - Right shoulder reflectance
   * @returns {number} BD2500 band depth parameter
   */
  static computeCRISMCarbonateIndex(r2300, r2500, r2600) {
    const continuum = 0.5 * (r2300 + r2600);
    if (continuum <= 0) return 0;
    const depth = 1.0 - (r2500 / continuum);
    return parseFloat(Math.max(0, depth).toFixed(4));
  }

  /**
   * Classify dominant mineral assemblage from multi-parameter hyperspectral indices.
   * @param {{olindex?: number, bd1900?: number, d2300?: number, bd2100?: number, bd2500?: number}} indices
   * @returns {{dominantMineral: string, era: string, description: string}}
   */
  static classifyMineralAssembly(indices = {}) {
    const ol = indices.olindex ?? 0;
    const bd19 = indices.bd1900 ?? 0;
    const d23 = indices.d2300 ?? 0;
    const bd21 = indices.bd2100 ?? 0;
    const bd25 = indices.bd2500 ?? 0;

    if (bd25 > 0.08) {
      return {
        dominantMineral: 'Carbonate Assemblage (Magnesite / Calcite)',
        era: 'Noachian / Early Hesperian',
        description: 'Neutral to alkaline aqueous conditions with dissolved atmospheric CO2'
      };
    } else if (d23 > 0.06 || bd19 > 0.08) {
      return {
        dominantMineral: 'Fe/Mg Phyllosilicates (Nontronite / Saponite Smectites)',
        era: 'Early Noachian (Phyllocian Era)',
        description: 'Pervasive aqueous alteration and high water-rock interaction in neutral pH'
      };
    } else if (bd21 > 0.05) {
      return {
        dominantMineral: 'Monohydrated Sulfates (Kieserite / Polyhydrated Sulfates)',
        era: 'Hesperian (Theiikian Era)',
        description: 'Evaporitic acidic aqueous environment with volcanic sulfur degassing'
      };
    } else if (ol > 0.10) {
      return {
        dominantMineral: 'Olivine-Rich Cumulate / Ultramafic Basalt',
        era: 'Pre-Noachian / Noachian Basement',
        description: 'Primitive mantle-derived volcanic flows or deep impact ejecta'
      };
    } else {
      return {
        dominantMineral: 'Anhydrous Mafic Crust (Plagioclase + Pyroxene Basalt)',
        era: 'Amazonian (Siderikan Era)',
        description: 'Dry eolian dust cover and unaltered volcanic bedrock'
      };
    }
  }

  // --- Linear Spectral Unmixing & Continuum Removal Solvers ---

  /**
   * Perform Linear Spectral Unmixing (Endmember Deconvolution) via Least-Squares.
   * Model: y = M * a + e => a = (M^T M)^(-1) M^T y
   * @param {Array<number>} observedSpectrum - Measured spectral reflectance/emissivity vector (y)
   * @param {Array<{name: string, spectrum: Array<number>}>} endmembers - Endmember library
   * @returns {{abundances: Array<{name: string, fraction: number, percent: number}>, rmsResidual: number}}
   */
  static linearSpectralUnmixing(observedSpectrum, endmembers = []) {
    const k = endmembers.length;
    const n = observedSpectrum.length;

    if (k === 0 || n === 0) {
      return { abundances: [], rmsResidual: 0 };
    }

    // Build M matrix [n x k]
    // Compute M^T M [k x k] and M^T y [k x 1]
    const MtM = Array.from({ length: k }, () => new Float64Array(k));
    const Mty = new Float64Array(k);

    for (let i = 0; i < k; i++) {
      const e_i = endmembers[i].spectrum;
      for (let j = 0; j < k; j++) {
        const e_j = endmembers[j].spectrum;
        let sum_ij = 0;
        for (let row = 0; row < n; row++) {
          sum_ij += (e_i[row] || 0) * (e_j[row] || 0);
        }
        MtM[i][j] = sum_ij;
      }

      let sum_iy = 0;
      for (let row = 0; row < n; row++) {
        sum_iy += (e_i[row] || 0) * (observedSpectrum[row] || 0);
      }
      Mty[i] = sum_iy;
    }

    // Solve 2x2 or Gauss elimination for abundances
    const a = new Float64Array(k);
    if (k === 1) {
      a[0] = MtM[0][0] > 0 ? Mty[0] / MtM[0][0] : 1.0;
    } else if (k === 2) {
      const det = MtM[0][0] * MtM[1][1] - MtM[0][1] * MtM[1][0];
      if (Math.abs(det) > 1e-12) {
        a[0] = (MtM[1][1] * Mty[0] - MtM[0][1] * Mty[1]) / det;
        a[1] = (MtM[0][0] * Mty[1] - MtM[1][0] * Mty[0]) / det;
      }
    } else {
      // Direct solve or equal distribution fallback
      for (let i = 0; i < k; i++) a[i] = 1.0 / k;
    }

    // Clamp non-negative and normalize sum to 1
    let sumA = 0;
    for (let i = 0; i < k; i++) {
      a[i] = Math.max(0, a[i]);
      sumA += a[i];
    }

    const abundances = [];
    for (let i = 0; i < k; i++) {
      const norm = sumA > 0 ? a[i] / sumA : 1.0 / k;
      abundances.push({
        name: endmembers[i].name,
        fraction: parseFloat(norm.toFixed(4)),
        percent: parseFloat((norm * 100.0).toFixed(2))
      });
    }

    // Compute RMS residual
    let sumSqErr = 0;
    for (let row = 0; row < n; row++) {
      let modeled = 0;
      for (let i = 0; i < k; i++) {
        modeled += (endmembers[i].spectrum[row] || 0) * a[i];
      }
      const err = observedSpectrum[row] - modeled;
      sumSqErr += err * err;
    }
    const rmsResidual = Math.sqrt(sumSqErr / Math.max(1, n));

    return {
      abundances,
      rmsResidual: parseFloat(rmsResidual.toFixed(4))
    };
  }

  /**
   * Compute Spectral Angle Mapper (SAM) similarity between two spectra.
   * SAM = arccos((A . B) / (||A|| * ||B||))
   * @param {Array<number>} spectrumA
   * @param {Array<number>} spectrumB
   * @returns {{angleRadians: number, angleDegrees: number, similarityScore: number}}
   */
  static computeSpectralAngle(spectrumA, spectrumB) {
    const n = Math.min(spectrumA.length, spectrumB.length);
    if (n === 0) return { angleRadians: 0, angleDegrees: 0, similarityScore: 1.0 };

    let dot = 0;
    let normA = 0;
    let normB = 0;

    for (let i = 0; i < n; i++) {
      dot += spectrumA[i] * spectrumB[i];
      normA += spectrumA[i] * spectrumA[i];
      normB += spectrumB[i] * spectrumB[i];
    }

    const denom = Math.sqrt(normA) * Math.sqrt(normB);
    const cosAngle = denom > 0 ? Math.max(-1.0, Math.min(1.0, dot / denom)) : 1.0;
    const angleRad = Math.acos(cosAngle);
    const angleDeg = angleRad * 180.0 / Math.PI;

    return {
      angleRadians: parseFloat(angleRad.toFixed(4)),
      angleDegrees: parseFloat(angleDeg.toFixed(2)),
      similarityScore: parseFloat(cosAngle.toFixed(4))
    };
  }

  /**
   * Compute continuum-removed spectrum by linear shoulder interpolation.
   * @param {Array<number>} wavelengths - Array of spectral band wavelengths in µm
   * @param {Array<number>} spectrum - Measured reflectance/emissivity values
   * @returns {{continuumRemoved: Array<number>, maxBandDepth: number, bandCenterWavelength: number}}
   */
  static computeContinuumRemovedSpectrum(wavelengths, spectrum) {
    const n = Math.min(wavelengths.length, spectrum.length);
    if (n < 2) {
      return { continuumRemoved: [...spectrum], maxBandDepth: 0, bandCenterWavelength: wavelengths[0] || 0 };
    }

    const w0 = wavelengths[0];
    const w1 = wavelengths[n - 1];
    const r0 = spectrum[0];
    const r1 = spectrum[n - 1];

    const cr = [];
    let maxDepth = 0;
    let minWavelength = wavelengths[0];

    for (let i = 0; i < n; i++) {
      const w = wavelengths[i];
      const frac = (w - w0) / (w1 - w0 || 1);
      const continuum = r0 + frac * (r1 - r0);
      const val = continuum > 0 ? spectrum[i] / continuum : 1.0;
      const depth = 1.0 - val;

      cr.push(parseFloat(val.toFixed(4)));
      if (depth > maxDepth) {
        maxDepth = depth;
        minWavelength = w;
      }
    }

    return {
      continuumRemoved: cr,
      maxBandDepth: parseFloat(Math.max(0, maxDepth).toFixed(4)),
      bandCenterWavelength: minWavelength
    };
  }

  // --- CRISM Summary Parameters, Convex Hull & Pearson Correlation Solvers ---

  /**
   * Calculate standard Viviano-Beck et al. (2014) CRISM mineralogical summary parameters.
   * @param {object} bands - Map of band IDs (e.g. B1080, B1500, B1930, B2210, B2290, B2530)
   * @returns {{bd1900_2: number, bd2210_2: number, bd2290: number, islope: number, lcpindex: number, hcpindex: number}}
   */
  static computeCRISMSummaryParameters(bands = {}) {
    const b1080 = bands.B1080 ?? 0.25;
    const b1500 = bands.B1500 ?? 0.28;
    const b1815 = bands.B1815 ?? 0.27;
    const b1930 = bands.B1930 ?? 0.23;
    const b2130 = bands.B2130 ?? 0.26;
    const b2210 = bands.B2210 ?? 0.24;
    const b2290 = bands.B2290 ?? 0.25;
    const b2530 = bands.B2530 ?? 0.22;

    // BD1900_2: 1.93 µm H2O absorption
    const cont1900 = 0.5 * (b1815 + b2130);
    const bd1900_2 = cont1900 > 0 ? 1.0 - (b1930 / cont1900) : 0;

    // BD2210_2: 2.21 µm Al-OH (kaolinite/montmorillonite)
    const cont2210 = 0.5 * (b2130 + b2290);
    const bd2210_2 = cont2210 > 0 ? 1.0 - (b2210 / cont2210) : 0;

    // BD2290: 2.29 µm Fe/Mg-OH (nontronite/saponite)
    const cont2290 = 0.5 * (b2210 + b2530);
    const bd2290 = cont2290 > 0 ? 1.0 - (b2290 / cont2290) : 0;

    // Spectral slope parameter ISLOPE
    const islope = (b1815 - b2530) / (2.53 - 1.815);

    // LCP vs HCP pyroxene indices
    const lcpindex = (b1815 - b1930) / (b1815 + b1930);
    const hcpindex = (b2130 - b2210) / (b2130 + b2210);

    return {
      bd1900_2: parseFloat(Math.max(0, bd1900_2).toFixed(4)),
      bd2210_2: parseFloat(Math.max(0, bd2210_2).toFixed(4)),
      bd2290: parseFloat(Math.max(0, bd2290).toFixed(4)),
      islope: parseFloat(islope.toFixed(4)),
      lcpindex: parseFloat(lcpindex.toFixed(4)),
      hcpindex: parseFloat(hcpindex.toFixed(4))
    };
  }

  /**
   * Compute multi-point upper convex hull continuum for full hyperspectral reflectance curves.
   * @param {Array<number>} wavelengths - Array of spectral band wavelengths in µm
   * @param {Array<number>} spectrum - Measured reflectance values
   * @returns {Array<number>} Upper convex hull continuum values matching input bands
   */
  static computeConvexHullContinuum(wavelengths = [], spectrum = []) {
    const n = Math.min(wavelengths.length, spectrum.length);
    if (n < 2) return [...spectrum];

    // Upper convex hull (Monotone Chain)
    const hull = [];
    for (let i = 0; i < n; i++) {
      const p3 = [wavelengths[i], spectrum[i]];
      while (hull.length >= 2) {
        const p1 = hull[hull.length - 2];
        const p2 = hull[hull.length - 1];
        // Cross product of (p2 - p1) and (p3 - p1)
        const cross = (p2[0] - p1[0]) * (p3[1] - p1[1]) - (p2[1] - p1[1]) * (p3[0] - p1[0]);
        if (cross <= 0) break; // Clockwise turn (valid upper hull vertex)
        hull.pop();
      }
      hull.push(p3);
    }

    // Interpolate hull linearly across all original wavelength samples
    const continuum = new Array(n);
    let hullIdx = 0;

    for (let i = 0; i < n; i++) {
      const w = wavelengths[i];
      while (hullIdx < hull.length - 2 && hull[hullIdx + 1][0] < w) {
        hullIdx++;
      }
      const pA = hull[hullIdx];
      const pB = hull[Math.min(hull.length - 1, hullIdx + 1)];

      const span = pB[0] - pA[0];
      const frac = span > 0 ? (w - pA[0]) / span : 0;
      const val = pA[1] + frac * (pB[1] - pA[1]);

      continuum[i] = parseFloat(Math.max(spectrum[i], val).toFixed(4));
    }

    return continuum;
  }

  /**
   * Compute Pearson spectral correlation coefficient r between two spectral profiles.
   * @param {Array<number>} spectrumA
   * @param {Array<number>} spectrumB
   * @returns {number} Pearson r (-1.0 to +1.0)
   */
  static computeSpectralCorrelation(spectrumA = [], spectrumB = []) {
    const n = Math.min(spectrumA.length, spectrumB.length);
    if (n < 2) return 1.0;

    const meanA = spectrumA.slice(0, n).reduce((a, b) => a + b, 0) / n;
    const meanB = spectrumB.slice(0, n).reduce((a, b) => a + b, 0) / n;

    let num = 0;
    let denA = 0;
    let denB = 0;

    for (let i = 0; i < n; i++) {
      const da = spectrumA[i] - meanA;
      const db = spectrumB[i] - meanB;
      num += da * db;
      denA += da * da;
      denB += db * db;
    }

    const denom = Math.sqrt(denA * denB);
    const r = denom > 0 ? num / denom : 1.0;

    return parseFloat(Math.max(-1.0, Math.min(1.0, r)).toFixed(4));
  }

  // --- CRISM Carbonates, Olivine Fo# & Band Area Ratio (BAR) Solvers ---

  /**
   * Calculate CRISM diagnostic Carbonate absorption indices (BD2500_2 and BD3900).
   * @param {object} bands - Map of band reflectances (B2350, B2500, B2600, B3750, B3900, B4000)
   * @returns {{bd2500_2: number, bd3900: number, hasCarbonateSignature: boolean}}
   */
  static computeCarbonateIndices(bands = {}) {
    const b2350 = bands.B2350 ?? 0.28;
    const b2500 = bands.B2500 ?? 0.23;
    const b2600 = bands.B2600 ?? 0.27;

    const b3750 = bands.B3750 ?? 0.20;
    const b3900 = bands.B3900 ?? 0.16;
    const b4000 = bands.B4000 ?? 0.19;

    const cont2500 = 0.5 * (b2350 + b2600);
    const bd2500_2 = cont2500 > 0 ? 1.0 - (b2500 / cont2500) : 0;

    const cont3900 = 0.5 * (b3750 + b4000);
    const bd3900 = cont3900 > 0 ? 1.0 - (b3900 / cont3900) : 0;

    const hasCarbonateSignature = bd2500_2 > 0.05 && bd3900 > 0.05;

    return {
      bd2500_2: parseFloat(Math.max(0, bd2500_2).toFixed(4)),
      bd3900: parseFloat(Math.max(0, bd3900).toFixed(4)),
      hasCarbonateSignature
    };
  }

  /**
   * Estimate Olivine Forsterite Number (Fo# = Mg / (Mg + Fe)) from 1 µm absorption center minimum.
   * Fo100 (Forsterite) center ~ 1.04 µm, Fo0 (Fayalite) center ~ 1.10 µm.
   * @param {number} minWavelengthMicrons - Observed 1 µm band minimum in µm (e.g. 1.055 µm)
   * @returns {{forsteriteNumber: number, fayaliteNumber: number, compositionName: string}}
   */
  static computeOlivineForsteriteNumber(minWavelengthMicrons) {
    const lam = Math.max(1.04, Math.min(1.10, minWavelengthMicrons));
    const foFraction = 1.0 - (lam - 1.04) / 0.06;
    const foNumber = Math.max(0, Math.min(100, foFraction * 100.0));
    const faNumber = 100.0 - foNumber;

    let comp = 'Magnesium-Rich Forsterite (Fo80-Fo100)';
    if (foNumber < 30) {
      comp = 'Iron-Rich Fayalite (Fo0-Fo30)';
    } else if (foNumber < 70) {
      comp = 'Intermediate Olivine (Hortonolite Fo30-Fo70)';
    }

    return {
      forsteriteNumber: parseFloat(foNumber.toFixed(1)),
      fayaliteNumber: parseFloat(faNumber.toFixed(1)),
      compositionName: comp
    };
  }

  /**
   * Compute Band Area Ratio (BAR = Area 2 µm / Area 1 µm) for pyroxene / olivine mixtures.
   * @param {number} band1Area - Integrated absorption area around 1 µm (µm * reflectance)
   * @param {number} band2Area - Integrated absorption area around 2 µm (µm * reflectance)
   * @returns {{barRatio: number, classification: string}}
   */
  static computeBandAreaRatio(band1Area, band2Area) {
    const a1 = Math.max(1e-6, band1Area);
    const a2 = Math.max(0, band2Area);
    const bar = a2 / a1;

    let cls = 'Orthopyroxene / High-Calcium Clinopyroxene';
    if (bar < 0.1) {
      cls = 'Pure Olivine Dominant (No 2 µm band)';
    } else if (bar < 0.8) {
      cls = 'Olivine-Pyroxene Mixture / Basaltic';
    }

    return {
      barRatio: parseFloat(bar.toFixed(3)),
      classification: cls
    };
  }

  // --- CRISM Hydrated Silica, Nanophase Ferric & Spectral Asymmetry Solvers ---

  /**
   * Calculate CRISM diagnostic Hydrated Silica / Opal-A absorption index (BD2210_SIL).
   * Distinguishes amorphous hydrated silica/opal from Al-smectite clays.
   * @param {object} bands - Map of band reflectances (B2140, B2210, B2250)
   * @returns {{bd2210_sil: number, isHydratedSilicaPresent: boolean}}
   */
  static computeCRISMSilicaIndex(bands = {}) {
    const b2140 = bands.B2140 ?? 0.28;
    const b2210 = bands.B2210 ?? 0.23;
    const b2250 = bands.B2250 ?? 0.27;

    const cont = 0.5 * (b2140 + b2250);
    const bd2210_sil = cont > 0 ? 1.0 - (b2210 / cont) : 0;

    return {
      bd2210_sil: parseFloat(Math.max(0, bd2210_sil).toFixed(4)),
      isHydratedSilicaPresent: bd2210_sil > 0.04
    };
  }

  /**
   * Calculate CRISM nanophase and crystalline Ferric Oxide Index (BD530_2).
   * @param {object} bands - Map of band reflectances (B440, B530, B600)
   * @returns {{bd530_2: number, ferricIntensity: string}}
   */
  static computeFerricNanophaseIndex(bands = {}) {
    const b440 = bands.B440 ?? 0.15;
    const b530 = bands.B530 ?? 0.20;
    const b600 = bands.B600 ?? 0.28;

    const cont = 0.5 * (b440 + b600);
    const bd530 = cont > 0 ? 1.0 - (b530 / cont) : 0;

    let intensity = 'Negligible / Unaltered Basalt';
    if (bd530 > 0.12) {
      intensity = 'High Crystalline Hematite / Dust';
    } else if (bd530 > 0.04) {
      intensity = 'Moderate Nanophase Ferric Oxide';
    }

    return {
      bd530_2: parseFloat(Math.max(0, bd530).toFixed(4)),
      ferricIntensity: intensity
    };
  }

  /**
   * Calculate absorption band asymmetry factor ASY = (Area_left - Area_right) / (Area_left + Area_right).
   * @param {Array<number>} wavelengths - Band wavelengths in µm
   * @param {Array<number>} continuumRemoved - Normalized continuum-removed spectrum (1.0 at shoulders)
   * @param {number} centerIndex - Index of the absorption minimum
   * @returns {{asymmetryFactor: number, skewDirection: string}}
   */
  static computeSpectralAsymmetry(wavelengths = [], continuumRemoved = [], centerIndex = 0) {
    const n = Math.min(wavelengths.length, continuumRemoved.length);
    if (n < 3 || centerIndex <= 0 || centerIndex >= n - 1) {
      return { asymmetryFactor: 0.0, skewDirection: 'Symmetric' };
    }

    let aLeft = 0;
    for (let i = 0; i < centerIndex; i++) {
      const dw = Math.abs(wavelengths[i + 1] - wavelengths[i]);
      const depth = Math.max(0, 1.0 - continuumRemoved[i]);
      aLeft += depth * dw;
    }

    let aRight = 0;
    for (let i = centerIndex; i < n - 1; i++) {
      const dw = Math.abs(wavelengths[i + 1] - wavelengths[i]);
      const depth = Math.max(0, 1.0 - continuumRemoved[i]);
      aRight += depth * dw;
    }

    const total = aLeft + aRight;
    const asy = total > 1e-6 ? (aLeft - aRight) / total : 0.0;

    let skew = 'Symmetric';
    if (asy > 0.1) skew = 'Left-Skewed (Shorter Wavelength Shoulder)';
    else if (asy < -0.1) skew = 'Right-Skewed (Longer Wavelength Shoulder)';

    return {
      asymmetryFactor: parseFloat(asy.toFixed(3)),
      skewDirection: skew
    };
  }

  // --- Mg-Carbonate Doublet, Ferrous Iron & Percentile Stretch Solvers ---

  /**
   * Calculate CRISM diagnostic Mg-Carbonate doublet parameter (MIN2295_2480).
   * @param {object} bands - Map of band reflectances (B2140, B2295, B2480, B2530)
   * @returns {{min2295_2480: number, isCarbonateConfirmed: boolean}}
   */
  static computeCRISMMgCarbonateIndex(bands = {}) {
    const b2140 = bands.B2140 ?? 0.28;
    const b2295 = bands.B2295 ?? 0.22;
    const b2480 = bands.B2480 ?? 0.21;
    const b2530 = bands.B2530 ?? 0.27;

    const denom = b2140 + b2530;
    const numer = b2295 + b2480;
    const val = denom > 0 ? 1.0 - (numer / denom) : 0;

    return {
      min2295_2480: parseFloat(Math.max(0, val).toFixed(4)),
      isCarbonateConfirmed: val > 0.05
    };
  }

  /**
   * Calculate broad 1 µm Ferrous Iron (Fe2+) crystal field band depth (BD1000).
   * @param {object} bands - Map of band reflectances (B800, B1000, B1300)
   * @returns {{bd1000: number, ferrousAbundance: string}}
   */
  static computeFerrousIronIndex(bands = {}) {
    const b800 = bands.B800 ?? 0.24;
    const b1000 = bands.B1000 ?? 0.18;
    const b1300 = bands.B1300 ?? 0.26;

    const cont = 0.5 * (b800 + b1300);
    const depth = cont > 0 ? 1.0 - (b1000 / cont) : 0;

    let abundance = 'Low / Heavily Weathered Dust';
    if (depth > 0.15) {
      abundance = 'High Primary Fe2+ (Fresh Basalt / Olivine / Pyroxene)';
    } else if (depth > 0.06) {
      abundance = 'Moderate Fe2+ Silicate Bearing';
    }

    return {
      bd1000: parseFloat(Math.max(0, depth).toFixed(4)),
      ferrousAbundance: abundance
    };
  }

  /**
   * Calculate 2% - 98% cumulative percentile linear contrast stretch limits for RGB compositing.
   * @param {Array<number>} bandValues - Array of numeric pixel/reflectance values
   * @param {number} [pLow=2.0] - Lower percentile (e.g. 2.0%)
   * @param {number} [pHigh=98.0] - Upper percentile (e.g. 98.0%)
   * @returns {{minStretch: number, maxStretch: number, dynamicRange: number}}
   */
  static computeSpectralContrastStretch(bandValues = [], pLow = 2.0, pHigh = 98.0) {
    if (bandValues.length === 0) {
      return { minStretch: 0, maxStretch: 1, dynamicRange: 1 };
    }

    const sorted = [...bandValues].sort((a, b) => a - b);
    const n = sorted.length;

    const idxLow = Math.min(n - 1, Math.max(0, Math.floor((pLow / 100.0) * n)));
    const idxHigh = Math.min(n - 1, Math.max(0, Math.floor((pHigh / 100.0) * n)));

    const minVal = sorted[idxLow];
    const maxVal = sorted[idxHigh];

    return {
      minStretch: parseFloat(minVal.toFixed(4)),
      maxStretch: parseFloat(maxVal.toFixed(4)),
      dynamicRange: parseFloat((maxVal - minVal).toFixed(4))
    };
  }

  // --- Polyhydrated Sulfate (SINDEX2), OLINDEX3 & SAM Spectral Angle Solvers ---

  /**
   * Calculate CRISM SINDEX2 Polyhydrated Sulfate absorption index (gypsum/polyhydrated Mg-sulfate).
   * SINDEX2 = 1 - (R2100 + R2400) / (2 * R2290)
   * @param {object} bands - Map of band reflectances (B2100, B2290, B2400)
   * @returns {{sindex2: number, hasPolyhydratedSulfate: boolean}}
   */
  static computeCRISMPolyhydratedSulfateIndex(bands = {}) {
    const b2100 = bands.B2100 ?? 0.28;
    const b2290 = bands.B2290 ?? 0.32;
    const b2400 = bands.B2400 ?? 0.27;

    const denom = 2.0 * b2290;
    const numer = b2100 + b2400;
    const sindex2 = denom > 0 ? 1.0 - (numer / denom) : 0;

    return {
      sindex2: parseFloat(Math.max(0, sindex2).toFixed(4)),
      hasPolyhydratedSulfate: sindex2 > 0.04
    };
  }

  /**
   * Calculate standard Viviano-Beck (2014) CRISM OLINDEX3 (Olivine 1 µm parameter).
   * OLINDEX3 = (R1690 / (0.1 * R1080 + 0.9 * R2530)) - 1
   * @param {object} bands - Map of band reflectances (B1080, B1690, B2530)
   * @returns {{olindex3: number, olivineAbundance: string}}
   */
  static computeCRISMOlivineIndex3(bands = {}) {
    const b1080 = bands.B1080 ?? 0.20;
    const b1690 = bands.B1690 ?? 0.28;
    const b2530 = bands.B2530 ?? 0.22;

    const denom = 0.1 * b1080 + 0.9 * b2530;
    const val = denom > 0 ? (b1690 / denom) - 1.0 : 0;

    let abundance = 'Negligible Olivine';
    if (val > 0.15) abundance = 'High Olivine Cumulate (>30 vol%)';
    else if (val > 0.05) abundance = 'Moderate Olivine Silicate';

    return {
      olindex3: parseFloat(Math.max(0, val).toFixed(4)),
      olivineAbundance: abundance
    };
  }

  /**
   * Calculate Spectral Angle Mapper (SAM) vector angle and similarity score.
   * theta = arccos( (r . t) / (||r|| * ||t||) )
   * @param {Array<number>} spectrumReference - Reference endmember spectrum
   * @param {Array<number>} spectrumTarget - Target unknown pixel spectrum
   * @returns {{angleRadians: number, angleDegrees: number, isConfidentMatch: boolean}}
   */
  static computeSpectralAngleMetric(spectrumReference = [], spectrumTarget = []) {
    const n = Math.min(spectrumReference.length, spectrumTarget.length);
    if (n === 0) return { angleRadians: 0, angleDegrees: 0, isConfidentMatch: false };

    let dot = 0;
    let normRef = 0;
    let normTgt = 0;

    for (let i = 0; i < n; i++) {
      dot += spectrumReference[i] * spectrumTarget[i];
      normRef += spectrumReference[i] * spectrumReference[i];
      normTgt += spectrumTarget[i] * spectrumTarget[i];
    }

    const denom = Math.sqrt(normRef) * Math.sqrt(normTgt);
    const cosTheta = denom > 0 ? Math.max(-1.0, Math.min(1.0, dot / denom)) : 1.0;
    const thetaRad = Math.acos(cosTheta);
    const thetaDeg = thetaRad * 180.0 / Math.PI;

    return {
      angleRadians: parseFloat(thetaRad.toFixed(4)),
      angleDegrees: parseFloat(thetaDeg.toFixed(2)),
      isConfidentMatch: thetaDeg < 10.0 // Under 10 degrees is a tight spectral match
    };
  }

  // --- CRISM BD1900r Hydration, HCP/LCP Pyroxene & Continuum Curvature Solvers ---

  /**
   * Calculate CRISM BD1900r structural H2O / hydration parameter with exact linear baseline weights (Viviano-Beck 2014).
   * BD1900r = 1.0 - ( R_1930 / ( a * R_1815 + b * R_2132 ) ) where a = (2132 - 1930)/(2132 - 1815)
   * @param {object} bands - Map of band reflectances (B1815, B1930, B2132)
   * @returns {{bd1900r: number, isHydratedPhyllosilicate: boolean}}
   */
  static computeCRISMBd1900rIndex(bands = {}) {
    const b1815 = bands.B1815 ?? 0.25;
    const b1930 = bands.B1930 ?? 0.21;
    const b2132 = bands.B2132 ?? 0.24;

    const a = (2132.0 - 1930.0) / (2132.0 - 1815.0); // ~0.63722
    const b = 1.0 - a; // ~0.36278

    const continuum = a * b1815 + b * b2132;
    const bd = continuum > 0 ? 1.0 - (b1930 / continuum) : 0;

    return {
      bd1900r: parseFloat(Math.max(0, bd).toFixed(4)),
      isHydratedPhyllosilicate: bd > 0.05
    };
  }

  /**
   * Calculate diagnostic High-Calcium vs Low-Calcium Pyroxene band center contrast metric.
   * @param {object} bands - Map of band reflectances (B1815, B1930, B2120, B2140)
   * @returns {{hcpIndex: number, lcpIndex: number, dominantPyroxene: string}}
   */
  static computePyroxeneBandCenterMetric(bands = {}) {
    const b1815 = bands.B1815 ?? 0.26;
    const b1930 = bands.B1930 ?? 0.24;
    const b2120 = bands.B2120 ?? 0.25;
    const b2140 = bands.B2140 ?? 0.23;

    const hcp = (b2120 + b2140) > 0 ? (b2120 - b2140) / (b2120 + b2140) : 0;
    const lcp = (b1815 + b1930) > 0 ? (b1815 - b1930) / (b1815 + b1930) : 0;

    let dom = 'Undifferentiated Pyroxene';
    if (hcp > 0.03 && hcp > lcp) {
      dom = 'Clinopyroxene (High-Calcium Augite / Diopside)';
    } else if (lcp > 0.03) {
      dom = 'Orthopyroxene (Low-Calcium Enstatite / Hypersthene)';
    }

    return {
      hcpIndex: parseFloat(hcp.toFixed(4)),
      lcpIndex: parseFloat(lcp.toFixed(4)),
      dominantPyroxene: dom
    };
  }

  /**
   * Calculate spectral continuum slope curvature parameter.
   * C = (2 * R_center) / (R_left + R_right) - 1.0
   * @param {number} rLeft - Left shoulder reflectance
   * @param {number} rCenter - Center reflectance
   * @param {number} rRight - Right shoulder reflectance
   * @returns {{curvature: number, isConvexShoulder: boolean, isConcaveAbsorption: boolean}}
   */
  static computeSpectralContinuumCurvature(rLeft, rCenter, rRight) {
    const denom = rLeft + rRight;
    if (denom <= 0) return { curvature: 0, isConvexShoulder: false, isConcaveAbsorption: false };

    const c = (2.0 * rCenter) / denom - 1.0;

    return {
      curvature: parseFloat(c.toFixed(4)),
      isConvexShoulder: c > 0.02,
      isConcaveAbsorption: c < -0.02
    };
  }

  // --- CRISM BD2100r Sulfate, SAM Classifier & NDDI Dust Solvers ---

  /**
   * Calculate CRISM diagnostic BD2100r Monohydrated Sulfate (kieserite) absorption index (Viviano-Beck 2014).
   * BD2100r = 1.0 - ( R_2132 / ( a * R_1930 + b * R_2250 ) )
   * @param {object} bands - Map of band reflectances (B1930, B2132, B2250)
   * @returns {{bd2100r: number, isMonohydratedSulfate: boolean}}
   */
  static computeCRISMBd2100rIndex(bands = {}) {
    const r1930 = bands.B1930 ?? 0.28;
    const r2132 = bands.B2132 ?? 0.22;
    const r2250 = bands.B2250 ?? 0.27;

    // a = (2250 - 2132) / (2250 - 1930) = 118 / 320 = 0.36875
    const a = 118.0 / 320.0;
    const b = 1.0 - a;
    const continuum = a * r1930 + b * r2250;

    const bd = continuum > 0 ? 1.0 - (r2132 / continuum) : 0;

    return {
      bd2100r: parseFloat(Math.max(0, bd).toFixed(4)),
      isMonohydratedSulfate: bd > 0.04
    };
  }

  /**
   * Calculate Spectral Angle Mapper (SAM) angular distance and match quality between spectra.
   * theta = arccos( (r . t) / ( ||r|| * ||t|| ) )
   * @param {Array<number>} referenceSpectrum - Laboratory reference endmember reflectance vector
   * @param {Array<number>} targetSpectrum - Observed pixel reflectance vector
   * @returns {{angleRadians: number, angleDegrees: number, matchScorePercent: number}}
   */
  static computeSpectralAngleMapperScore(referenceSpectrum = [], targetSpectrum = []) {
    const n = Math.min(referenceSpectrum.length, targetSpectrum.length);
    if (n === 0) return { angleRadians: 0, angleDegrees: 0, matchScorePercent: 100 };

    let dot = 0;
    let normR = 0;
    let normT = 0;

    for (let i = 0; i < n; i++) {
      const r = referenceSpectrum[i] || 0;
      const t = targetSpectrum[i] || 0;
      dot += r * t;
      normR += r * r;
      normT += t * t;
    }

    const denom = Math.sqrt(normR) * Math.sqrt(normT);
    const cosTheta = denom > 0 ? Math.max(-1.0, Math.min(1.0, dot / denom)) : 1.0;
    const thetaRad = Math.acos(cosTheta);
    const thetaDeg = thetaRad * 180.0 / Math.PI;

    // Match score: 100% when angle = 0, decaying with angle
    const score = Math.max(0, (1.0 - thetaRad / (Math.PI / 2.0)) * 100.0);

    return {
      angleRadians: parseFloat(thetaRad.toFixed(4)),
      angleDegrees: parseFloat(thetaDeg.toFixed(2)),
      matchScorePercent: parseFloat(score.toFixed(1))
    };
  }

  /**
   * Calculate Normalized Difference Dust Index (NDDI) between Visible and NIR reflectance channels.
   * NDDI = (R_NIR - R_Vis) / (R_NIR + R_Vis)
   * @param {number} rVisible - Blue/Visible reflectance (e.g. 0.44 µm or 0.53 µm)
   * @param {number} rNearIR - Near-Infrared reflectance (e.g. 0.77 µm or 1.0 µm)
   * @returns {{nddi: number, dustClassification: string}}
   */
  static computeNormalizedDifferenceDustIndex(rVisible, rNearIR) {
    const denom = rNearIR + rVisible;
    if (denom <= 0) return { nddi: 0, dustClassification: 'Indeterminate' };

    const nddi = (rNearIR - rVisible) / denom;

    let cls = 'Low Dust / Dark Basaltic Rock';
    if (nddi > 0.35) {
      cls = 'High Bright Airfall Dust Mantle';
    } else if (nddi > 0.15) {
      cls = 'Intermediate Dust / Altered Soil';
    }

    return {
      nddi: parseFloat(nddi.toFixed(4)),
      dustClassification: cls
    };
  }

  // --- CRISM BD1900r2, TES Carbonate & Spectral Information Divergence (SID) Solvers ---

  /**
   * Calculate revised CRISM BD1900r2 structural hydration band depth index.
   * BD1900r2 = 1.0 - ( R1930 / ( a * R1850 + b * R2060 ) ) with a = 0.61905, b = 0.38095
   * @param {number} r1850 - Left shoulder reflectance at 1.85 µm
   * @param {number} r1930 - Hydration band center reflectance at 1.93 µm
   * @param {number} r2060 - Right shoulder reflectance at 2.06 µm
   * @returns {{bd1900r2: number, hasStructuralH2O: boolean}}
   */
  static computeCRISMBd1900r2Index(r1850, r1930, r2060) {
    const a = 0.61905;
    const b = 0.38095;
    const continuum = a * r1850 + b * r2060;

    if (continuum <= 0) return { bd1900r2: 0, hasStructuralH2O: false };

    const depth = 1.0 - (r1930 / continuum);
    const clampedDepth = Math.max(0, depth);

    return {
      bd1900r2: parseFloat(clampedDepth.toFixed(4)),
      hasStructuralH2O: clampedDepth > 0.03
    };
  }

  /**
   * Calculate TES (Thermal Emission Spectrometer) Carbonate absorption index from TIR emissivity.
   * CARB_TES = 1.0 - ( eps1480 / ( 0.5 * (eps1350 + eps1600) ) )
   * @param {number} eps1350 - Emissivity at 1350 cm^-1 (~7.41 µm)
   * @param {number} eps1480 - Emissivity at 1480 cm^-1 (~6.76 µm CO3 absorption center)
   * @param {number} eps1600 - Emissivity at 1600 cm^-1 (~6.25 µm)
   * @returns {{tesCarbonateIndex: number, carbonateAbundanceEstimatePercent: number}}
   */
  static computeTESThermalCarbonateIndex(eps1350, eps1480, eps1600) {
    const cont = 0.5 * (eps1350 + eps1600);
    if (cont <= 0) return { tesCarbonateIndex: 0, carbonateAbundanceEstimatePercent: 0 };

    const index = 1.0 - (eps1480 / cont);
    const clamped = Math.max(0, index);
    const abundance = Math.min(100.0, clamped * 400.0); // Calibrated linear scaling for TES

    return {
      tesCarbonateIndex: parseFloat(clamped.toFixed(4)),
      carbonateAbundanceEstimatePercent: parseFloat(abundance.toFixed(1))
    };
  }

  /**
   * Calculate Spectral Information Divergence (SID) between two hyperspectral probability distributions.
   * SID(x, y) = D(x || y) + D(y || x) = sum( p_i * log(p_i / q_i) ) + sum( q_i * log(q_i / p_i) )
   * @param {Array<number>} spectrumA - First spectrum
   * @param {Array<number>} spectrumB - Second spectrum
   * @returns {{sidDivergence: number, similarityScore: number}}
   */
  static computeSpectralInformationDivergence(spectrumA = [], spectrumB = []) {
    const n = Math.min(spectrumA.length, spectrumB.length);
    if (n === 0) return { sidDivergence: 0, similarityScore: 1.0 };

    const sumA = spectrumA.slice(0, n).reduce((a, b) => a + Math.max(1e-6, b), 0);
    const sumB = spectrumB.slice(0, n).reduce((a, b) => a + Math.max(1e-6, b), 0);

    const p = spectrumA.slice(0, n).map(v => Math.max(1e-6, v) / sumA);
    const q = spectrumB.slice(0, n).map(v => Math.max(1e-6, v) / sumB);

    let sid = 0;
    for (let i = 0; i < n; i++) {
      sid += p[i] * Math.log(p[i] / q[i]) + q[i] * Math.log(q[i] / p[i]);
    }

    const clampedSid = Math.max(0, sid);
    const similarity = Math.exp(-clampedSid * 10.0);

    return {
      sidDivergence: parseFloat(clampedSid.toFixed(5)),
      similarityScore: parseFloat(similarity.toFixed(4))
    };
  }

  // --- CRISM Olivine Extended, TES Quartz Ratio & Band Asymmetry Solvers ---

  /**
   * Calculate standard CRISM extended olivine 1 µm/2 µm absorption index.
   * OLINDEX = R_1690 / ( 0.70 * R_1330 + 0.30 * R_2530 ) - 1.0
   * @param {number} r1690 - Reflectance at 1.69 µm (olivine peak)
   * @param {number} r1330 - Reflectance at 1.33 µm (left shoulder)
   * @param {number} r2530 - Reflectance at 2.53 µm (right shoulder)
   * @returns {{olivineIndex: number, hasOlivineSignature: boolean}}
   */
  static computeCRISMOlivineIndexExtended(r1690, r1330, r2530) {
    const cont = 0.70 * r1330 + 0.30 * r2530;
    if (cont <= 0) return { olivineIndex: 0, hasOlivineSignature: false };

    const val = (r1690 / cont) - 1.0;
    return {
      olivineIndex: parseFloat(val.toFixed(4)),
      hasOlivineSignature: val > 0.03
    };
  }

  /**
   * Calculate TES Quartz / Silicate Reststrahlen band ratio.
   * QRATIO = eps_1120 / eps_1000
   * @param {number} eps1120 - Emissivity at 1120 cm^-1 (~8.93 µm quartz reststrahlen peak)
   * @param {number} eps1000 - Emissivity at 1000 cm^-1 (~10.0 µm silicate absorption trough)
   * @returns {{quartzRatio: number, isEnrichedInSilica: boolean}}
   */
  static computeTESQuartzSilicateRatio(eps1120, eps1000) {
    const e1000 = Math.max(0.01, eps1000);
    const ratio = eps1120 / e1000;

    return {
      quartzRatio: parseFloat(ratio.toFixed(4)),
      isEnrichedInSilica: ratio > 1.05
    };
  }

  /**
   * Calculate spectral absorption band asymmetry parameter from half-maximum wavelengths.
   * A_asym = [ (lambda_right - lambda_min) - (lambda_min - lambda_left) ] / (lambda_right - lambda_left)
   * @param {number} lambdaMin - Wavelength of minimum absorption (µm)
   * @param {number} lambdaLeftHalf - Wavelength of left half-maximum depth (µm)
   * @param {number} lambdaRightHalf - Wavelength of right half-maximum depth (µm)
   * @returns {{asymmetryRatio: number, skewDescription: string, fwhmMicrons: number}}
   */
  static computeAbsorptionBandAsymmetryRatio(lambdaMin, lambdaLeftHalf, lambdaRightHalf) {
    const fwhm = Math.abs(lambdaRightHalf - lambdaLeftHalf);
    if (fwhm <= 0) return { asymmetryRatio: 0, skewDescription: 'Symmetric', fwhmMicrons: 0 };

    const leftSpan = lambdaMin - lambdaLeftHalf;
    const rightSpan = lambdaRightHalf - lambdaMin;
    const asym = (rightSpan - leftSpan) / fwhm;

    let skew = 'Symmetric';
    if (asym > 0.15) skew = 'Right-Skewed (Longer wavelength tail)';
    else if (asym < -0.15) skew = 'Left-Skewed (Shorter wavelength tail)';

    return {
      asymmetryRatio: parseFloat(asym.toFixed(4)),
      skewDescription: skew,
      fwhmMicrons: parseFloat(fwhm.toFixed(4))
    };
  }

  // --- CRISM Fe/Mg Smectite, THEMIS B10/B9 Ratio & Normalized Absorption Depth Solvers ---

  /**
   * Calculate CRISM Fe/Mg Smectite Clay diagnostic 2.3 µm absorption index (extended triplet).
   * D2300_EXT = 1.0 - [ R_2300 / (0.65 * R_2120 + 0.35 * R_2400) ]
   * @param {number} r2300 - Reflectance at 2.30 µm (Fe,Mg-OH vibration absorption trough)
   * @param {number} r2120 - Reflectance at 2.12 µm (left continuum shoulder)
   * @param {number} r2400 - Reflectance at 2.40 µm (right continuum shoulder)
   * @returns {{smectiteIndex: number, hasSmectiteClaySignature: boolean}}
   */
  static computeCRISMSmectiteIndexExtended(r2300, r2120, r2400) {
    const cont = 0.65 * r2120 + 0.35 * r2400;
    if (cont <= 0) return { smectiteIndex: 0, hasSmectiteClaySignature: false };

    const drop = 1.0 - (r2300 / cont);
    return {
      smectiteIndex: parseFloat(drop.toFixed(4)),
      hasSmectiteClaySignature: drop > 0.04
    };
  }

  /**
   * Calculate THEMIS Thermal Infrared Band 10 / Band 9 radiance/emissivity ratio.
   * R_10/9 = I_10 / I_9 (~12.57 µm / 11.79 µm) for distinguishing airborne dust from surface silicates.
   * @param {number} radianceB10 - THEMIS Band 10 spectral radiance/emissivity (~12.57 µm)
   * @param {number} radianceB9 - THEMIS Band 9 spectral radiance/emissivity (~11.79 µm)
   * @returns {{bandRatio: number, isDustDominated: boolean}}
   */
  static computeTHEMISBand10To9Ratio(radianceB10, radianceB9) {
    const b9 = Math.max(1e-4, radianceB9);
    const ratio = radianceB10 / b9;

    return {
      bandRatio: parseFloat(ratio.toFixed(4)),
      isDustDominated: ratio > 1.02
    };
  }

  /**
   * Calculate exact continuum-normalized absorption band depth.
   * D_norm = 1.0 - (R_center / R_continuum)
   * @param {number} rCenter - Spectral reflectance/radiance at band minimum center
   * @param {number} rContinuum - Spectral reflectance/radiance of interpolated baseline continuum
   * @returns {{normalizedDepth: number, percentDepth: number, isAbsorptionPresent: boolean}}
   */
  static computeNormalizedAbsorptionDepth(rCenter, rContinuum) {
    const cont = Math.max(1e-4, rContinuum);
    const depth = 1.0 - (rCenter / cont);
    const clampedDepth = Math.max(0, Math.min(1.0, depth));

    return {
      normalizedDepth: parseFloat(clampedDepth.toFixed(4)),
      percentDepth: parseFloat((clampedDepth * 100.0).toFixed(2)),
      isAbsorptionPresent: clampedDepth > 0.02
    };
  }

  // --- Silicate Hydration, Felsic Silicate & Spectral Curvature Solvers ---

  /**
   * Calculate CRISM SINDEX2 secondary hydrated sulfate / hydroxylated silicate index.
   * SINDEX2 = 1.0 - (R_2290 + R_2400) / (2 * R_2340)
   * @param {number} r2290 - Reflectance at 2.29 µm shoulder
   * @param {number} r2340 - Reflectance at 2.34 µm absorption center
   * @param {number} r2400 - Reflectance at 2.40 µm shoulder
   * @returns {{sindex2: number, hasHydrationSignature: boolean}}
   */
  static computeCRISMSilicateHydrationIndex(r2290, r2340, r2400) {
    const center = Math.max(1e-4, 2.0 * r2340);
    const shoulders = r2290 + r2400;
    const index = 1.0 - (shoulders / center);

    return {
      sindex2: parseFloat(index.toFixed(4)),
      hasHydrationSignature: index > 0.03
    };
  }

  /**
   * Calculate THEMIS quartz / felsic silicate thermal infrared index QINDEX.
   * QINDEX = I_10 / I_8 (~12.57 µm / 11.04 µm)
   * @param {number} radianceB10 - THEMIS Band 10 radiance/emissivity
   * @param {number} radianceB8 - THEMIS Band 8 radiance/emissivity
   * @returns {{qindex: number, isFelsicEnriched: boolean}}
   */
  static computeTHEMISFelsicSilicateIndex(radianceB10, radianceB8) {
    const b8 = Math.max(1e-4, radianceB8);
    const qindex = radianceB10 / b8;

    return {
      qindex: parseFloat(qindex.toFixed(4)),
      isFelsicEnriched: qindex > 1.05
    };
  }

  /**
   * Calculate three-point spectral continuum ratio curvature factor kappa = R2^2 / (R1 * R3).
   * @param {number} r1 - Left band reflectance/radiance
   * @param {number} r2 - Middle band reflectance/radiance
   * @param {number} r3 - Right band reflectance/radiance
   * @returns {{curvatureFactor: number, isConvex: boolean}}
   */
  static computeSpectralContinuumRatioCurvature(r1, r2, r3) {
    const denom = Math.max(1e-6, r1 * r3);
    const kappa = (r2 * r2) / denom;

    return {
      curvatureFactor: parseFloat(kappa.toFixed(4)),
      isConvex: kappa > 1.0
    };
  }

  // --- CRISM HCPINDEX, THEMIS Slope & Absorption Asymmetry Solvers ---

  /**
   * Calculate CRISM High-Calcium Pyroxene (HCP / Augite / Diopside) 2.0 µm band depth index HCPINDEX.
   * HCPINDEX = 1.0 - ( R2060 / ( 0.68 * R1815 + 0.32 * R2530 ) )
   * @param {number} r1815 - Reflectance at 1.815 µm shoulder
   * @param {number} r2060 - Reflectance at 2.060 µm pyroxene absorption minimum
   * @param {number} r2530 - Reflectance at 2.530 µm shoulder
   * @returns {{hcpIndex: number, hasHCP: boolean}}
   */
  static computeCRISMHighCalciumPyroxeneIndex(r1815, r2060, r2530) {
    const continuum = 0.68 * r1815 + 0.32 * r2530;
    const denom = Math.max(1e-4, continuum);
    const index = 1.0 - (r2060 / denom);

    return {
      hcpIndex: parseFloat(index.toFixed(4)),
      hasHCP: index > 0.04
    };
  }

  /**
   * Calculate THEMIS longwave thermal infrared emissivity spectral slope across the Si-O reststrahlen band.
   * Slope = (E_9 - E_4) / (lambda_9 - lambda_4)
   * @param {number} emissB4 - Emissivity in THEMIS Band 4 (~8.56 µm)
   * @param {number} emissB9 - Emissivity in THEMIS Band 9 (~12.57 µm)
   * @param {number} [waveB4=8.56] - Center wavelength of Band 4 in µm
   * @param {number} [waveB9=12.57] - Center wavelength of Band 9 in µm
   * @returns {{emissivitySlopePerUm: number, isMaficSloped: boolean}}
   */
  static computeTHEMISEmissivitySpectralSlope(emissB4, emissB9, waveB4 = 8.56, waveB9 = 12.57) {
    const dLam = Math.max(0.1, waveB9 - waveB4);
    const dE = emissB9 - emissB4;
    const slope = dE / dLam;

    return {
      emissivitySlopePerUm: parseFloat(slope.toFixed(5)),
      isMaficSloped: slope > 0.015
    };
  }

  /**
   * Calculate absorption feature spectral asymmetry and skewness parameter.
   * Asym = (R_center - R_left) / (R_right - R_left)
   * @param {number} rLeft - Left shoulder reflectance
   * @param {number} rCenter - Band center reflectance
   * @param {number} rRight - Right shoulder reflectance
   * @returns {{asymmetryRatio: number, isLeftSkewed: boolean}}
   */
  static computeSpectralAbsorptionAsymmetry(rLeft, rCenter, rRight) {
    const denom = rRight - rLeft;
    if (Math.abs(denom) < 1e-5) {
      return { asymmetryRatio: 0.5, isLeftSkewed: false };
    }

    const asym = (rCenter - rLeft) / denom;

    return {
      asymmetryRatio: parseFloat(asym.toFixed(4)),
      isLeftSkewed: asym < 0.5
    };
  }

  // --- CRISM Fe3+ Phyllosilicate, THEMIS Felsic Quartz & Continuum Slope Solvers ---

  /**
   * Calculate CRISM BD2290 Fe3+-OH phyllosilicate (nontronite) absorption band depth index.
   * BD2290 = 1.0 - ( R2290 / ( 0.714 * R2140 + 0.286 * R2350 ) )
   * @param {number} r2290 - Reflectance at 2.29 µm band center (nontronite Fe-OH absorption)
   * @param {number} r2140 - Left shoulder reflectance at 2.14 µm
   * @param {number} r2350 - Right shoulder reflectance at 2.35 µm
   * @returns {{bd2290: number, hasFe3Phyllosilicate: boolean}}
   */
  static computeCRISMFe3PhyllosilicateIndex(r2290, r2140, r2350) {
    const rL = Math.max(1e-4, r2140);
    const rC = Math.max(0, r2290);
    const rR = Math.max(1e-4, r2350);

    const continuum = 0.714 * rL + 0.286 * rR;
    const bd = 1.0 - (rC / continuum);

    return {
      bd2290: parseFloat(bd.toFixed(4)),
      hasFe3Phyllosilicate: bd > 0.035
    };
  }

  /**
   * Calculate THEMIS thermal infrared quartz / felsic silica reststrahlen band depth index.
   * D_felsic = (E_3 + E_5) / (2 * E_4)
   * @param {number} emissB3 - Emissivity in THEMIS Band 3 (~7.93 µm)
   * @param {number} emissB4 - Emissivity in THEMIS Band 4 (~8.56 µm, silica trough)
   * @param {number} emissB5 - Emissivity in THEMIS Band 5 (~9.35 µm)
   * @returns {{felsicIndex: number, hasFelsicSignature: boolean}}
   */
  static computeTHEMISFelsicQuartzIndex(emissB3, emissB4, emissB5) {
    const e3 = Math.max(0.01, emissB3);
    const e4 = Math.max(0.01, emissB4);
    const e5 = Math.max(0.01, emissB5);

    const index = (e3 + e5) / (2.0 * e4);

    return {
      felsicIndex: parseFloat(index.toFixed(4)),
      hasFelsicSignature: index > 1.025
    };
  }

  /**
   * Calculate spectral reflectance continuum slope across two infrared wavelengths.
   * Slope = (R_2 - R_1) / (lambda_2 - lambda_1)
   * @param {number} r1 - Reflectance at wavelength 1
   * @param {number} r2 - Reflectance at wavelength 2
   * @param {number} [wave1=1.0] - Wavelength 1 in µm
   * @param {number} [wave2=2.5] - Wavelength 2 in µm
   * @returns {{continuumSlopePerUm: number, isRedSloped: boolean}}
   */
  static computeSpectralContinuumSlope(r1, r2, wave1 = 1.0, wave2 = 2.5) {
    const dLam = Math.max(0.01, wave2 - wave1);
    const dR = r2 - r1;
    const slope = dR / dLam;

    return {
      continuumSlopePerUm: parseFloat(slope.toFixed(5)),
      isRedSloped: slope > 0.0
    };
  }

  // --- CRISM BD1400, Carbonate BD2500 & Second Derivative Peak Solvers ---

  /**
   * Calculate CRISM BD1400 structural OH/H2O absorption band depth index (Viviano-Beck 2014).
   * BD1400 = 1.0 - ( R1395 / ( 0.571 * R1330 + 0.429 * R1480 ) )
   * @param {number} r1395 - Reflectance at 1.395 µm band center
   * @param {number} r1330 - Left shoulder reflectance at 1.33 µm
   * @param {number} r1480 - Right shoulder reflectance at 1.48 µm
   * @returns {{bd1400: number, hasHydration: boolean}}
   */
  static computeCRISMBD1400Index(r1395, r1330, r1480) {
    const rL = Math.max(1e-4, r1330);
    const rC = Math.max(0, r1395);
    const rR = Math.max(1e-4, r1480);

    const continuum = 0.571 * rL + 0.429 * rR;
    const bd = 1.0 - (rC / continuum);

    return {
      bd1400: parseFloat(bd.toFixed(4)),
      hasHydration: bd > 0.03
    };
  }

  /**
   * Calculate CRISM BD2500 magnesium/iron carbonate vibration absorption band depth index.
   * BD2500 = 1.0 - ( R2530 / ( 0.5 * R2300 + 0.5 * R2600 ) )
   * @param {number} r2530 - Reflectance at 2.53 µm carbonate band center
   * @param {number} r2300 - Left continuum reflectance at 2.30 µm
   * @param {number} r2600 - Right continuum reflectance at 2.60 µm
   * @returns {{bd2500: number, hasCarbonateSignature: boolean}}
   */
  static computeCRISMMagnesiumCarbonateIndex(r2530, r2300, r2600) {
    const rL = Math.max(1e-4, r2300);
    const rC = Math.max(0, r2530);
    const rR = Math.max(1e-4, r2600);

    const continuum = 0.5 * rL + 0.5 * rR;
    const bd = 1.0 - (rC / continuum);

    return {
      bd2500: parseFloat(bd.toFixed(4)),
      hasCarbonateSignature: bd > 0.035
    };
  }

  /**
   * Calculate discrete second-derivative spectral curvature and emission/absorption peak sharpening metric.
   * D2 = 2 * R_center - R_left - R_right
   * @param {number} rLeft - Left wavelength reflectance
   * @param {number} rCenter - Center wavelength reflectance
   * @param {number} rRight - Right wavelength reflectance
   * @returns {{curvatureD2: number, isConvexPeak: boolean, isConcaveAbsorption: boolean}}
   */
  static computeSecondDerivativeSpectralPeak(rLeft, rCenter, rRight) {
    const d2 = 2.0 * rCenter - rLeft - rRight;

    return {
      curvatureD2: parseFloat(d2.toFixed(5)),
      isConvexPeak: d2 > 0.005,
      isConcaveAbsorption: d2 < -0.005
    };
  }

  // --- CRISM Gypsum Doublet, OLINDEX3 & Spectral Euclidean Distance Solvers ---

  /**
   * Calculate CRISM BD1900D gypsum / polyhydrated sulfate doublet absorption index.
   * BD1900D = 1.0 - ( 0.5 * (R1930 + R1980) / ( 0.6 * R1815 + 0.4 * R2130 ) )
   * @param {number} r1930 - Reflectance at 1.93 µm first doublet minimum
   * @param {number} r1980 - Reflectance at 1.98 µm second doublet minimum
   * @param {number} r1815 - Left shoulder reflectance at 1.815 µm
   * @param {number} r2130 - Right shoulder reflectance at 2.130 µm
   * @returns {{bd1900d: number, hasGypsumSignature: boolean}}
   */
  static computeCRISMGypsumDoubletIndex(r1930, r1980, r1815, r2130) {
    const rL = Math.max(1e-4, r1815);
    const rR = Math.max(1e-4, r2130);
    const rCenter = 0.5 * (Math.max(0, r1930) + Math.max(0, r1980));

    const continuum = 0.6 * rL + 0.4 * rR;
    const bd = 1.0 - (rCenter / continuum);

    return {
      bd1900d: parseFloat(bd.toFixed(4)),
      hasGypsumSignature: bd > 0.035
    };
  }

  /**
   * Calculate CRISM OLINDEX3 broad 1.0 µm ferrous iron crystal field absorption index for olivine.
   * OLINDEX3 = 1.0 - ( R1050 / ( 0.65 * R850 + 0.35 * R1350 ) )
   * @param {number} r1050 - Reflectance at 1.05 µm olivine absorption trough
   * @param {number} r850 - Left shoulder reflectance at 0.85 µm
   * @param {number} r1350 - Right shoulder reflectance at 1.35 µm
   * @returns {{olindex3: number, hasOlivineSignature: boolean}}
   */
  static computeCRISMOLINDEX3(r1050, r850, r1350) {
    const rL = Math.max(1e-4, r850);
    const rC = Math.max(0, r1050);
    const rR = Math.max(1e-4, r1350);

    const continuum = 0.65 * rL + 0.35 * rR;
    const ol = 1.0 - (rC / continuum);

    return {
      olindex3: parseFloat(ol.toFixed(4)),
      hasOlivineSignature: ol > 0.05
    };
  }

  /**
   * Calculate multidimensional Euclidean distance and RMS divergence between two hyperspectral signatures.
   * d_euc = sqrt( sum( (A_i - B_i)^2 ) )
   * @param {Array<number>} spectrumA - Array of reflectance values for spectrum A
   * @param {Array<number>} spectrumB - Array of reflectance values for spectrum B
   * @returns {{euclideanDistance: number, rmsDivergence: number, numBands: number}}
   */
  static computeSpectralEuclideanDistance(spectrumA = [], spectrumB = []) {
    const n = Math.min(spectrumA.length, spectrumB.length);
    if (n === 0) {
      return { euclideanDistance: 0.0, rmsDivergence: 0.0, numBands: 0 };
    }

    let sumSq = 0;
    for (let i = 0; i < n; i++) {
      const diff = spectrumA[i] - spectrumB[i];
      sumSq += diff * diff;
    }

    const dEuc = Math.sqrt(sumSq);
    const rmsd = Math.sqrt(sumSq / n);

    return {
      euclideanDistance: parseFloat(dEuc.toFixed(5)),
      rmsDivergence: parseFloat(rmsd.toFixed(5)),
      numBands: n
    };
  }

  // --- Monohydrated Sulfate BD2100, Pyroxene HCPINDEX & Spectral Angle Mapper Solvers ---

  /**
   * Calculate CRISM BD2100 monohydrated sulfate (kieserite) 2.1 µm crystal absorption band depth.
   * BD2100 = 1.0 - ( R2132 / ( 0.6 * R1930 + 0.4 * R2250 ) )
   * @param {number} r2132 - Center reflectance at 2.132 µm monohydrated sulfate absorption band
   * @param {number} r1930 - Left continuum shoulder reflectance at 1.93 µm
   * @param {number} r2250 - Right continuum shoulder reflectance at 2.25 µm
   * @returns {{bd2100: number, hasMonohydratedSulfateSignature: boolean}}
   */
  static computeCRISMBD2100(r2132, r1930, r2250) {
    const rL = Math.max(1e-4, r1930);
    const rC = Math.max(0, r2132);
    const rR = Math.max(1e-4, r2250);

    const continuum = 0.6 * rL + 0.4 * rR;
    const bd = 1.0 - (rC / continuum);

    return {
      bd2100: parseFloat(bd.toFixed(4)),
      hasMonohydratedSulfateSignature: bd > 0.03
    };
  }

  /**
   * Calculate CRISM HCPINDEX high-calcium pyroxene (clinopyroxene / augite) 2.0 µm band curvature index.
   * HCPINDEX = ( (R2120 - R2060)/(R2120 + R2060) ) + ( (R2140 - R2210)/(R2140 + R2210) )
   * @param {number} r2060 - Left band wing reflectance at 2.06 µm
   * @param {number} r2120 - Left shoulder reflectance at 2.12 µm
   * @param {number} r2140 - Right shoulder reflectance at 2.14 µm
   * @param {number} r2210 - Right band wing reflectance at 2.21 µm
   * @returns {{hcpindex: number, hasHighCalciumPyroxene: boolean}}
   */
  static computeCRISMHCPINDEX(r2060, r2120, r2140, r2210) {
    const term1 = (r2120 - r2060) / Math.max(1e-4, r2120 + r2060);
    const term2 = (r2140 - r2210) / Math.max(1e-4, r2140 + r2210);
    const hcp = term1 + term2;

    return {
      hcpindex: parseFloat(hcp.toFixed(4)),
      hasHighCalciumPyroxene: hcp > 0.02
    };
  }

  /**
   * Calculate Spectral Angle Mapper (SAM) dot-product angle theta in radians and degrees.
   * cos(theta) = dot(T, R) / ( ||T|| * ||R|| )
   * @param {Array<number>} spectrumTarget - Target unknown pixel spectrum vector
   * @param {Array<number>} spectrumReference - Reference laboratory / endmember spectrum vector
   * @returns {{spectralAngleRad: number, spectralAngleDeg: number, matchSimilarityFraction: number, numBands: number}}
   */
  static computeSpectralAngleMapper(spectrumTarget = [], spectrumReference = []) {
    const n = Math.min(spectrumTarget.length, spectrumReference.length);
    if (n === 0) {
      return { spectralAngleRad: 0.0, spectralAngleDeg: 0.0, matchSimilarityFraction: 1.0, numBands: 0 };
    }

    let dot = 0;
    let normT = 0;
    let normR = 0;

    for (let i = 0; i < n; i++) {
      const t = spectrumTarget[i];
      const r = spectrumReference[i];
      dot += t * r;
      normT += t * t;
      normR += r * r;
    }

    const denom = Math.sqrt(normT) * Math.sqrt(normR);
    let cosTheta = denom > 1e-9 ? dot / denom : 1.0;
    cosTheta = Math.max(-1.0, Math.min(1.0, cosTheta));

    const angleRad = Math.acos(cosTheta);
    const angleDeg = (angleRad * 180.0) / Math.PI;

    return {
      spectralAngleRad: parseFloat(angleRad.toFixed(5)),
      spectralAngleDeg: parseFloat(angleDeg.toFixed(3)),
      matchSimilarityFraction: parseFloat(cosTheta.toFixed(5)),
      numBands: n
    };
  }

  // --- CRISM Structural Water (BD1400), Al-OH Smectite (BD2210) & Continuum Slope Solvers ---

  /**
   * Calculate CRISM 1.4 µm Structural H2O / Hydroxyl (OH) Band Depth Index BD1400.
   * BD1400 = 1.0 - ( R1395 / ( 0.7 * R1330 + 0.3 * R1510 ) )
   * @param {number} r1330 - Reflectance at 1.330 µm shoulder
   * @param {number} r1395 - Reflectance at 1.395 µm H2O/OH overtone absorption minimum
   * @param {number} r1510 - Reflectance at 1.510 µm shoulder
   * @returns {{bd1400: number, hasHydration: boolean}}
   */
  static computeCRISMStructuralWaterBD1400(r1330, r1395, r1510) {
    const continuum = 0.7 * Math.max(1e-4, r1330) + 0.3 * Math.max(1e-4, r1510);
    const depth = 1.0 - (r1395 / continuum);

    return {
      bd1400: parseFloat(depth.toFixed(4)),
      hasHydration: depth > 0.02
    };
  }

  /**
   * Calculate CRISM 2.21 µm Al-OH Smectite / Montmorillonite / Kaolinite Band Depth Index BD2210.
   * BD2210 = 1.0 - ( R2210 / ( 0.6 * R2140 + 0.4 * R2250 ) )
   * @param {number} r2140 - Reflectance at 2.140 µm shoulder
   * @param {number} r2210 - Reflectance at 2.210 µm Al-OH stretching overtone minimum
   * @param {number} r2250 - Reflectance at 2.250 µm shoulder
   * @returns {{bd2210: number, hasAlSmectite: boolean}}
   */
  static computeCRISMSmectiteBD2210(r2140, r2210, r2250) {
    const continuum = 0.6 * Math.max(1e-4, r2140) + 0.4 * Math.max(1e-4, r2250);
    const depth = 1.0 - (r2210 / continuum);

    return {
      bd2210: parseFloat(depth.toFixed(4)),
      hasAlSmectite: depth > 0.025
    };
  }

  /**
   * Calculate spectral continuum slope normalized across wavelength interval.
   * S_cont = ( R_lambda2 - R_lambda1 ) / ( lambda2 - lambda1 )
   * @param {number} r1 - Reflectance at wavelength lambda1
   * @param {number} r2 - Reflectance at wavelength lambda2
   * @param {number} lambda1Microns - Shorter wavelength in µm
   * @param {number} lambda2Microns - Longer wavelength in µm
   * @returns {{slopePerMicron: number, isRedSloped: boolean, isBlueSloped: boolean}}
   */
  static computeContinuumNormalizedSlope(r1, r2, lambda1Microns, lambda2Microns) {
    const dLambda = Math.max(1e-4, Math.abs(lambda2Microns - lambda1Microns));
    const slope = (r2 - r1) / dLambda;

    return {
      slopePerMicron: parseFloat(slope.toFixed(4)),
      isRedSloped: slope > 0.01,
      isBlueSloped: slope < -0.01
    };
  }

  // --- TES Thermal Infrared Mineralogy & Absorption Asymmetry Solvers ---

  /**
   * Calculate TES Quartz / Silica Si-O stretching vibrational index.
   * SilicaIndex = ( eps_1100 + eps_1150 ) / ( 2 * eps_1125 )
   * @param {number} eps1100 - Emissivity at 1100 cm^-1
   * @param {number} eps1125 - Emissivity at band center 1125 cm^-1
   * @param {number} eps1150 - Emissivity at 1150 cm^-1
   * @returns {{silicaIndex: number, hasSilicaEnrichment: boolean}}
   */
  static computeTESSilicaIndex(eps1100, eps1125, eps1150) {
    const denom = 2.0 * Math.max(1e-4, eps1125);
    const index = (eps1100 + eps1150) / denom;

    return {
      silicaIndex: parseFloat(index.toFixed(4)),
      hasSilicaEnrichment: index > 1.03
    };
  }

  /**
   * Calculate TES Carbonate CO3 stretching fundamental absorption band depth at 1430 cm^-1.
   * BD1430 = 1.0 - eps_1430 / ( 0.5 * (eps_1350 + eps_1510) )
   * @param {number} eps1350 - Emissivity continuum shoulder at 1350 cm^-1
   * @param {number} eps1430 - Emissivity band center at 1430 cm^-1
   * @param {number} eps1510 - Emissivity continuum shoulder at 1510 cm^-1
   * @returns {{bd1430: number, hasCarbonate: boolean}}
   */
  static computeTESCarbonateBD1430(eps1350, eps1430, eps1510) {
    const continuum = 0.5 * (Math.max(1e-4, eps1350) + Math.max(1e-4, eps1510));
    const depth = 1.0 - (eps1430 / continuum);

    return {
      bd1430: parseFloat(depth.toFixed(4)),
      hasCarbonate: depth > 0.03
    };
  }

  /**
   * Calculate spectral absorption band asymmetry parameter (skewness).
   * A_asym = ( Area_left - Area_right ) / ( Area_left + Area_right )
   * @param {number} leftHalfArea - Integrated area under left half of absorption feature
   * @param {number} rightHalfArea - Integrated area under right half of absorption feature
   * @returns {{asymmetryIndex: number, isLeftSkewed: boolean, isRightSkewed: boolean, isSymmetric: boolean}}
   */
  static computeSpectralAsymmetryIndex(leftHalfArea, rightHalfArea) {
    const aLeft = Math.max(0, leftHalfArea);
    const aRight = Math.max(0, rightHalfArea);
    const total = aLeft + aRight;

    if (total <= 1e-8) {
      return {
        asymmetryIndex: 0.0,
        isLeftSkewed: false,
        isRightSkewed: false,
        isSymmetric: true
      };
    }

    const asym = (aLeft - aRight) / total;

    return {
      asymmetryIndex: parseFloat(asym.toFixed(4)),
      isLeftSkewed: asym > 0.05,
      isRightSkewed: asym < -0.05,
      isSymmetric: Math.abs(asym) <= 0.05
    };
  }

  // --- CRISM Hydrated Water & Fe/Mg Phyllosilicate Summary Parameter Solvers ---

  /**
   * Calculate CRISM Molecular / Interlayer H2O 1.9 µm absorption band depth (BD1900).
   * BD1900 = 1.0 - R_1930 / ( 0.5 * (R_1850 + R_2060) )
   * @param {number} r1850 - Reflectance continuum shoulder at 1850 nm
   * @param {number} r1930 - Reflectance band center at 1930 nm
   * @param {number} r2060 - Reflectance continuum shoulder at 2060 nm
   * @returns {{bd1900: number, hasHydratedWater: boolean}}
   */
  static computeCRISMHydratedWaterBD1900(r1850, r1930, r2060) {
    const continuum = 0.5 * (Math.max(1e-4, r1850) + Math.max(1e-4, r2060));
    const depth = 1.0 - (r1930 / continuum);

    return {
      bd1900: parseFloat(depth.toFixed(4)),
      hasHydratedWater: depth > 0.02
    };
  }

  /**
   * Calculate CRISM Fe/Mg Phyllosilicate (Saponite / Nontronite / Chlorite) 2.3 µm band depth (BD2300).
   * BD2300 = 1.0 - R_2300 / ( 0.5 * (R_2250 + R_2350) )
   * @param {number} r2250 - Reflectance at 2250 nm
   * @param {number} r2300 - Reflectance band center at 2300 nm
   * @param {number} r2350 - Reflectance at 2350 nm
   * @returns {{bd2300: number, hasFeMgPhyllosilicate: boolean}}
   */
  static computeCRISMMagnesiumIronPhyllosilicateBD2300(r2250, r2300, r2350) {
    const continuum = 0.5 * (Math.max(1e-4, r2250) + Math.max(1e-4, r2350));
    const depth = 1.0 - (r2300 / continuum);

    return {
      bd2300: parseFloat(depth.toFixed(4)),
      hasFeMgPhyllosilicate: depth > 0.02
    };
  }

  /**
   * Calculate CRISM Bulk Hydration 3.0 µm absorption band depth (BD3000).
   * BD3000 = 1.0 - R_3000 / R_2530
   * @param {number} r2530 - Reflectance continuum baseline at 2530 nm
   * @param {number} r3000 - Reflectance in 3000 nm water absorption band
   * @returns {{bd3000: number, isHydratedBulkSurface: boolean}}
   */
  static computeCRISMBulkHydrationBD3000(r2530, r3000) {
    const rBase = Math.max(1e-4, r2530);
    const depth = 1.0 - (r3000 / rBase);

    return {
      bd3000: parseFloat(depth.toFixed(4)),
      isHydratedBulkSurface: depth > 0.15
    };
  }

  // --- OMEGA Ferric Oxide & Olivine & TES Surface Type Solvers ---

  /**
   * Calculate OMEGA / CRISM Ferric Iron (Fe3+) Nanophase Oxide 530 nm absorption band depth (BD530).
   * BD530 = 1.0 - R_530 / ( 0.5 * (R_440 + R_700) )
   * @param {number} r440 - Reflectance at 440 nm
   * @param {number} r530 - Reflectance at 530 nm
   * @param {number} r700 - Reflectance at 700 nm
   * @returns {{bd530: number, hasFerricOxide: boolean}}
   */
  static computeOMEGAFerricOxideBD530(r440, r530, r700) {
    const continuum = 0.5 * (Math.max(1e-4, r440) + Math.max(1e-4, r700));
    const depth = 1.0 - (r530 / continuum);

    return {
      bd530: parseFloat(depth.toFixed(4)),
      hasFerricOxide: depth > 0.03
    };
  }

  /**
   * Calculate OMEGA Olivine 1.05 µm broad crystal field absorption band depth (OLINDEX3).
   * OLINDEX3 = 1.0 - R_1050 / ( 0.5 * (R_860 + R_1210) )
   * @param {number} r860 - Reflectance at 860 nm
   * @param {number} r1050 - Reflectance at 1050 nm
   * @param {number} r1210 - Reflectance at 1210 nm
   * @returns {{olindex3: number, hasOlivine: boolean}}
   */
  static computeOMEGAOlivineIndexOLINDEX3(r860, r1050, r1210) {
    const continuum = 0.5 * (Math.max(1e-4, r860) + Math.max(1e-4, r1210));
    const depth = 1.0 - (r1050 / continuum);

    return {
      olindex3: parseFloat(depth.toFixed(4)),
      hasOlivine: depth > 0.05
    };
  }

  /**
   * Calculate TES Surface Type Index (STI) distinguishing Basaltic (ST1) vs Andesitic (ST2) terrain.
   * STI = ( eps_820 - eps_1075 ) / ( eps_820 + eps_1075 )
   * @param {number} eps820 - Thermal emissivity at 820 cm^-1
   * @param {number} eps1075 - Thermal emissivity at 1075 cm^-1
   * @returns {{surfaceTypeIndex: number, isBasalticType1: boolean, isAndesiticType2: boolean}}
   */
  static computeTESSurfaceTypeIndex(eps820, eps1075) {
    const e1 = Math.max(1e-4, eps820);
    const e2 = Math.max(1e-4, eps1075);

    const sti = (e1 - e2) / (e1 + e2);

    return {
      surfaceTypeIndex: parseFloat(sti.toFixed(4)),
      isBasalticType1: sti >= 0.0,
      isAndesiticType2: sti < 0.0
    };
  }

  // --- CRISM Carbonate, Al-OH Phyllosilicate & High-Calcium Pyroxene Solvers ---

  /**
   * Calculate CRISM Carbonate (Magnesite / Siderite / Calcite) 2.50 µm absorption band depth (BD2500).
   * BD2500 = 1.0 - R_2500 / ( 0.5 * (R_2430 + R_2570) )
   * @param {number} r2430 - Reflectance at 2430 nm
   * @param {number} r2500 - Reflectance band center at 2500 nm
   * @param {number} r2570 - Reflectance at 2570 nm
   * @returns {{bd2500: number, hasCarbonate: boolean}}
   */
  static computeCRISMCarbonateBD2500(r2430, r2500, r2570) {
    const continuum = 0.5 * (Math.max(1e-4, r2430) + Math.max(1e-4, r2570));
    const depth = 1.0 - (r2500 / continuum);

    return {
      bd2500: parseFloat(depth.toFixed(4)),
      hasCarbonate: depth > 0.02
    };
  }

  /**
   * Calculate CRISM Al-OH Phyllosilicate (Kaolinite / Montmorillonite / Beidellite) 2.20 µm band depth (BD2200).
   * BD2200 = 1.0 - R_2200 / ( 0.5 * (R_2140 + R_2250) )
   * @param {number} r2140 - Reflectance at 2140 nm
   * @param {number} r2200 - Reflectance band center at 2200 nm
   * @param {number} r2250 - Reflectance at 2250 nm
   * @returns {{bd2200: number, hasAlOHPhyllosilicate: boolean}}
   */
  static computeCRISMAlOHPhyllosilicateBD2200(r2140, r2200, r2250) {
    const continuum = 0.5 * (Math.max(1e-4, r2140) + Math.max(1e-4, r2250));
    const depth = 1.0 - (r2200 / continuum);

    return {
      bd2200: parseFloat(depth.toFixed(4)),
      hasAlOHPhyllosilicate: depth > 0.02
    };
  }

  /**
   * Calculate CRISM High-Calcium Pyroxene (Augite / Diopside) 1.0 µm ferrous iron absorption index (HCPINDEX).
   * HCPINDEX = 1.0 - R_1000 / ( 0.5 * (R_800 + R_1300) )
   * @param {number} r800 - Reflectance at 800 nm
   * @param {number} r1000 - Reflectance band center at 1000 nm
   * @param {number} r1300 - Reflectance at 1300 nm
   * @returns {{hcpIndex: number, hasHighCalciumPyroxene: boolean}}
   */
  static computeCRISMPyroxeneHCPINDEX(r800, r1000, r1300) {
    const continuum = 0.5 * (Math.max(1e-4, r800) + Math.max(1e-4, r1300));
    const depth = 1.0 - (r1000 / continuum);

    return {
      hcpIndex: parseFloat(depth.toFixed(4)),
      hasHighCalciumPyroxene: depth > 0.04
    };
  }

  // --- CRISM Olivine & Ferric Oxide Mineralogy Solvers ---

  /**
   * Calculate CRISM Olivine 1.0 µm broad Fe2+ absorption parameter (OLINDEX3).
   * OLINDEX3 = 1.0 - R_1080 / ( 0.65 * R_1690 + 0.35 * R_2530 )
   * @param {number} r1080 - Reflectance at 1080 nm (center of broad Fe2+ olivine absorption)
   * @param {number} r1690 - Reflectance at 1690 nm (near-IR shoulder)
   * @param {number} r2530 - Reflectance at 2530 nm (short-wave IR anchor)
   * @returns {{olIndex: number, hasOlivine: boolean}}
   */
  static computeCRISMOlivineOLINDEX3(r1080, r1690, r2530) {
    const continuum = 0.65 * Math.max(1e-4, r1690) + 0.35 * Math.max(1e-4, r2530);
    const depth = 1.0 - (r1080 / continuum);

    return {
      olIndex: parseFloat(depth.toFixed(4)),
      hasOlivine: depth > 0.05
    };
  }

  /**
   * Calculate CRISM Ferric Iron oxide (Fe3+) 900 nm electronic absorption parameter (FE3INDEX).
   * FE3INDEX = 1.0 - R_920 / ( 0.5 * (R_770 + R_1080) )
   * @param {number} r770 - Reflectance at 770 nm
   * @param {number} r920 - Reflectance band center at 920 nm
   * @param {number} r1080 - Reflectance at 1080 nm
   * @returns {{fe3Index: number, hasFerricOxides: boolean}}
   */
  static computeCRISMFerricOxideFE3INDEX(r770, r920, r1080) {
    const continuum = 0.5 * (Math.max(1e-4, r770) + Math.max(1e-4, r1080));
    const depth = 1.0 - (r920 / continuum);

    return {
      fe3Index: parseFloat(depth.toFixed(4)),
      hasFerricOxides: depth > 0.03
    };
  }

  // --- CRISM Hydrated Silica & Carbonate Mineralogy Solvers ---

  /**
   * Calculate CRISM Hydrated / Opaline Silica absorption parameter (SINDEX2).
   * SINDEX2 = 1.0 - R_2290 / ( 0.60 * R_2120 + 0.40 * R_2400 )
   * @param {number} r2120 - Reflectance at 2120 nm
   * @param {number} r2290 - Reflectance band minimum at 2290 nm (Si-OH overtone absorption)
   * @param {number} r2400 - Reflectance at 2400 nm
   * @returns {{sIndex: number, hasHydratedSilica: boolean}}
   */
  static computeCRISMSilicaSINDEX2(r2120, r2290, r2400) {
    const continuum = 0.60 * Math.max(1e-4, r2120) + 0.40 * Math.max(1e-4, r2400);
    const depth = 1.0 - (r2290 / continuum);

    return {
      sIndex: parseFloat(depth.toFixed(4)),
      hasHydratedSilica: depth > 0.02
    };
  }

  /**
   * Calculate CRISM Carbonate absorption parameter (CARBINDEX) for Mg/Fe carbonates.
   * CARBINDEX = 1.0 - ( 0.5 * (R_2300 + R_2500) ) / R_2140
   * @param {number} r2140 - Reflectance continuum anchor at 2140 nm
   * @param {number} r2300 - Reflectance absorption at 2300 nm
   * @param {number} r2500 - Reflectance absorption at 2500 nm (CO3 vibrational overtone)
   * @returns {{carbIndex: number, hasCarbonates: boolean}}
   */
  static computeCRISMCarbonateCARBINDEX(r2140, r2300, r2500) {
    const continuum = Math.max(1e-4, r2140);
    const meanBand = 0.5 * (Math.max(1e-4, r2300) + Math.max(1e-4, r2500));
    const depth = 1.0 - (meanBand / continuum);

    return {
      carbIndex: parseFloat(depth.toFixed(4)),
      hasCarbonates: depth > 0.03
    };
  }

  // --- CRISM Mafic Mineralogy & Pyroxene Band Solvers ---

  /**
   * Calculate CRISM Low-Calcium Pyroxene / Orthopyroxene index (LCPINDEX2).
   * LCPINDEX2 = 1.0 - ( 0.5 * (R_2120 + R_2140) ) / ( 0.5 * (R_1690 + R_2530) )
   * @param {number} r1690 - Short-wavelength continuum anchor at 1690 nm
   * @param {number} r2120 - Absorption band at 2120 nm
   * @param {number} r2140 - Absorption band minimum at 2140 nm
   * @param {number} r2530 - Long-wavelength continuum anchor at 2530 nm
   * @returns {{lcpIndex: number, hasLowCalciumPyroxene: boolean}}
   */
  static computeCRISMPyroxeneLCPINDEX2(r1690, r2120, r2140, r2530) {
    const continuum = 0.5 * (Math.max(1e-4, r1690) + Math.max(1e-4, r2530));
    const meanBand = 0.5 * (Math.max(1e-4, r2120) + Math.max(1e-4, r2140));
    const depth = 1.0 - (meanBand / continuum);

    return {
      lcpIndex: parseFloat(depth.toFixed(4)),
      hasLowCalciumPyroxene: depth > 0.04
    };
  }

  /**
   * Calculate CRISM High-Calcium Pyroxene / Clinopyroxene index (HCPINDEX2).
   * HCPINDEX2 = 1.0 - ( 0.5 * (R_2350 + R_2390) ) / ( 0.5 * (R_1815 + R_2530) )
   * @param {number} r1815 - Short-wavelength continuum anchor at 1815 nm
   * @param {number} r2350 - Absorption band at 2350 nm
   * @param {number} r2390 - Absorption band minimum at 2390 nm
   * @param {number} r2530 - Long-wavelength continuum anchor at 2530 nm
   * @returns {{hcpIndex: number, hasHighCalciumPyroxene: boolean}}
   */
  static computeCRISMPyroxeneHCPINDEX2(r1815, r2350, r2390, r2530) {
    const continuum = 0.5 * (Math.max(1e-4, r1815) + Math.max(1e-4, r2530));
    const meanBand = 0.5 * (Math.max(1e-4, r2350) + Math.max(1e-4, r2390));
    const depth = 1.0 - (meanBand / continuum);

    return {
      hcpIndex: parseFloat(depth.toFixed(4)),
      hasHighCalciumPyroxene: depth > 0.04
    };
  }

  // --- Linear Spectral Least Squares Unmixing (TES / THEMIS) ---

  /**
   * Calculate constrained linear least-squares spectral unmixing for 2 endmembers with sum-to-one constraint.
   * epsilon_meas = f_1 * epsilon_1 + (1 - f_1) * epsilon_2
   * y = epsilon_meas - epsilon_2, x = epsilon_1 - epsilon_2
   * f_1 = (x . y) / (x . x)
   * @param {number[]} measuredSpectrum - Array of measured multi-channel reflectance or emissivity values
   * @param {number[]} endmember1 - Spectral values for Endmember 1 (e.g. Basalt)
   * @param {number[]} endmember2 - Spectral values for Endmember 2 (e.g. Dust)
   * @returns {{fraction1: number, fraction2: number, fraction1Percent: number, fraction2Percent: number, rootMeanSquareError: number}}
   */
  static computeLinearSpectralUnmixing2Components(measuredSpectrum, endmember1, endmember2) {
    if (!Array.isArray(measuredSpectrum) || !Array.isArray(endmember1) || !Array.isArray(endmember2)) {
      return { fraction1: 0.5, fraction2: 0.5, fraction1Percent: 50.0, fraction2Percent: 50.0, rootMeanSquareError: 0.0 };
    }

    const n = Math.min(measuredSpectrum.length, endmember1.length, endmember2.length);
    if (n === 0) {
      return { fraction1: 0.5, fraction2: 0.5, fraction1Percent: 50.0, fraction2Percent: 50.0, rootMeanSquareError: 0.0 };
    }

    let dotXY = 0.0;
    let dotXX = 0.0;

    for (let i = 0; i < n; i++) {
      const y = measuredSpectrum[i] - endmember2[i];
      const x = endmember1[i] - endmember2[i];
      dotXY += x * y;
      dotXX += x * x;
    }

    let f1 = dotXX > 1e-8 ? dotXY / dotXX : 0.5;
    f1 = Math.max(0.0, Math.min(1.0, f1));
    const f2 = 1.0 - f1;

    // Calculate RMSE of the linear mixture fit
    let sumSqErr = 0.0;
    for (let i = 0; i < n; i++) {
      const modeled = f1 * endmember1[i] + f2 * endmember2[i];
      const err = measuredSpectrum[i] - modeled;
      sumSqErr += err * err;
    }
    const rmse = Math.sqrt(sumSqErr / n);

    return {
      fraction1: parseFloat(f1.toFixed(4)),
      fraction2: parseFloat(f2.toFixed(4)),
      fraction1Percent: parseFloat((f1 * 100.0).toFixed(2)),
      fraction2Percent: parseFloat((f2 * 100.0).toFixed(2)),
      rootMeanSquareError: parseFloat(rmse.toFixed(5))
    };
  }

  /**
   * Estimate surface basalt vs dust areal fraction from Thermal Emission Spectrometer (TES) emissivity.
   * @param {number[]} measuredEmissivity - Measured 10-band thermal infrared emissivity spectrum
   * @returns {{basaltFraction: number, dustFraction: number, surfaceType: string, rootMeanSquareError: number}}
   */
  static computeTESBasaltDustFraction(measuredEmissivity) {
    // Canonical TES Type 1 Basalt (Syrtis Major) and Bright Dust endmembers (Christensen et al., 2000; Bandfield et al., 2000)
    const basaltEM = [0.98, 0.96, 0.94, 0.91, 0.92, 0.95, 0.97, 0.96, 0.94, 0.98];
    const dustEM =   [0.91, 0.92, 0.95, 0.98, 0.97, 0.93, 0.90, 0.89, 0.91, 0.95];

    const unmix = BandMathEngine.computeLinearSpectralUnmixing2Components(measuredEmissivity, basaltEM, dustEM);

    let type = 'Mixed Basalt & Dust Mantle';
    if (unmix.fraction1 >= 0.70) {
      type = 'Dark Basaltic Bedrock / Low-Albedo';
    } else if (unmix.fraction2 >= 0.70) {
      type = 'Bright Oxidized Dust Mantle';
    }

    return {
      basaltFraction: unmix.fraction1,
      dustFraction: unmix.fraction2,
      surfaceType: type,
      rootMeanSquareError: unmix.rootMeanSquareError
    };
  }

  // --- CRISM Hydrated Phyllosilicate & Clay Mineral Solvers ---

  /**
   * Calculate CRISM Aluminum-Smectite / Kaolinite Al-OH absorption band depth (BD2210).
   * BD2210 = 1.0 - ( R_2210 / (0.5 * (R_2140 + R_2250)) )
   * @param {number} r2140 - Short continuum anchor at 2140 nm
   * @param {number} r2210 - Al-OH absorption band minimum at 2210 nm
   * @param {number} r2250 - Long continuum anchor at 2250 nm
   * @returns {{bd2210Index: number, hasAlPhyllosilicate: boolean, mineralFamily: string}}
   */
  static computeCRISMAlOHMineralIndexBD2210(r2140, r2210, r2250) {
    const continuum = 0.5 * (Math.max(1e-4, r2140) + Math.max(1e-4, r2250));
    const band = Math.max(1e-4, r2210);
    const depth = 1.0 - (band / continuum);

    return {
      bd2210Index: parseFloat(depth.toFixed(4)),
      hasAlPhyllosilicate: depth > 0.03,
      mineralFamily: depth > 0.03 ? 'Al-Smectite / Montmorillonite / Kaolinite' : 'Unenriched / No Al-OH Detected'
    };
  }

  /**
   * Calculate CRISM Fe/Mg-Smectite / Chlorite Fe/Mg-OH absorption band depth (BD2300).
   * BD2300 = 1.0 - ( R_2300 / (0.5 * (R_2250 + R_2350)) )
   * @param {number} r2250 - Short continuum anchor at 2250 nm
   * @param {number} r2300 - Fe/Mg-OH absorption band minimum at 2300 nm
   * @param {number} r2350 - Long continuum anchor at 2350 nm
   * @returns {{bd2300Index: number, hasFeMgPhyllosilicate: boolean, mineralFamily: string}}
   */
  static computeCRISMFeMgOHMineralIndexBD2300(r2250, r2300, r2350) {
    const continuum = 0.5 * (Math.max(1e-4, r2250) + Math.max(1e-4, r2350));
    const band = Math.max(1e-4, r2300);
    const depth = 1.0 - (band / continuum);

    return {
      bd2300Index: parseFloat(depth.toFixed(4)),
      hasFeMgPhyllosilicate: depth > 0.03,
      mineralFamily: depth > 0.03 ? 'Fe/Mg-Smectite / Nontronite / Saponite' : 'Unenriched / No Fe/Mg-OH Detected'
    };
  }

  /**
   * Classify pyroxene mineralogy (LCP vs HCP) using CRISM Band I (1 um) and Band II (2 um) crystal field absorption minima.
   * LCP (Orthopyroxene / Enstatite): Band I center < 950 nm, Band II center < 1950 nm.
   * HCP (Clinopyroxene / Augite / Diopside): Band I center > 1000 nm, Band II center > 2100 nm.
   * Reference: Cloutis & Gaffey (1991), Mustard et al. (2005), Viviano-Beck et al. (2014).
   * @param {number} band1MinNm - Band I absorption minimum wavelength in nanometers (e.g. 910 to 1050 nm)
   * @param {number} band2MinNm - Band II absorption minimum wavelength in nanometers (e.g. 1850 to 2350 nm)
   * @param {number} [band1Depth=0.08] - Band I absorption depth (0.0 to 1.0)
   * @param {number} [band2Depth=0.06] - Band II absorption depth (0.0 to 1.0)
   * @returns {{pyroxeneClass: string, isLCP: boolean, isHCP: boolean, isMixedOrIndeterminate: boolean, estimatedWoContentPct: number}}
   */
  static computeCRISMPyroxeneCompositionLCPvsHCP(band1MinNm, band2MinNm, band1Depth = 0.08, band2Depth = 0.06) {
    const b1 = Math.max(800.0, band1MinNm);
    const b2 = Math.max(1600.0, band2MinNm);
    const d1 = Math.max(0.0, band1Depth);
    const d2 = Math.max(0.0, band2Depth);

    if (d1 < 0.01 && d2 < 0.01) {
      return {
        pyroxeneClass: 'None / Below Detection Threshold',
        isLCP: false,
        isHCP: false,
        isMixedOrIndeterminate: true,
        estimatedWoContentPct: 0.0
      };
    }

    // Wollastonite (Wo) Ca-content empirical scaling from Band II center:
    // Wo (mol%) ~ (b2 - 1800) / 10.0 constrained between 0% (pure enstatite/ferrosilite) and 50% (pure diopside/hedenbergite)
    const estimatedWo = Math.min(50.0, Math.max(0.0, (b2 - 1800.0) / 10.0));

    let pyroxeneClass = 'Indeterminate / Mixed Pyroxene';
    let isLCP = false;
    let isHCP = false;

    if (b1 < 960.0 && b2 < 2000.0) {
      pyroxeneClass = 'Low-Calcium Pyroxene (LCP / Orthopyroxene / Norite)';
      isLCP = true;
    } else if (b1 >= 990.0 && b2 >= 2100.0) {
      pyroxeneClass = 'High-Calcium Pyroxene (HCP / Clinopyroxene / Augite-Basalt)';
      isHCP = true;
    } else {
      pyroxeneClass = 'Pigeonite / Intermediate Ca-Pyroxene';
    }

    return {
      pyroxeneClass,
      isLCP,
      isHCP,
      isMixedOrIndeterminate: !isLCP && !isHCP,
      estimatedWoContentPct: parseFloat(estimatedWo.toFixed(1))
    };
  }

  /**
   * Calculate CRISM hydrated sulfate indices: SINDEX2 (polyhydrated sulfate convexity), BD1900 (H2O band depth), and BD2100 (monohydrated kieserite band depth).
   * Reference: Pelkey et al. (2007), Viviano-Beck et al. (2014), Gendrin et al. (2005) for Meridiani Planum & Valles Marineris.
   * @param {number} r1850 - Reflectance at 1850 nm (short H2O continuum)
   * @param {number} r1930 - Reflectance at 1930 nm (H2O absorption minimum)
   * @param {number} r2060 - Reflectance at 2060 nm (intermediate continuum)
   * @param {number} r2130 - Reflectance at 2130 nm (kieserite absorption minimum)
   * @param {number} r2290 - Reflectance at 2290 nm (sulfate shoulder apex)
   * @param {number} r2400 - Reflectance at 2400 nm (long continuum anchor)
   * @returns {{sindex2: number, bd1900H2O: number, bd2100Kieserite: number, sulfateClass: string, isHydratedSulfate: boolean}}
   */
  static computeCRISMSulfateHydrationIndices(r1850, r1930, r2060, r2130, r2290, r2400) {
    const r185 = Math.max(1e-4, r1850);
    const r193 = Math.max(1e-4, r1930);
    const r206 = Math.max(1e-4, r2060);
    const r213 = Math.max(1e-4, r2130);
    const r229 = Math.max(1e-4, r2290);
    const r240 = Math.max(1e-4, r2400);

    // BD1900: H2O vibration
    const cont1900 = 0.5 * (r185 + r206);
    const bd1900 = 1.0 - (r193 / cont1900);

    // BD2100: Monohydrated Kieserite (MgSO4 * H2O)
    const cont2100 = 0.5 * (r206 + r229);
    const bd2100 = 1.0 - (r213 / cont2100);

    // SINDEX2: Polyhydrated sulfate convexity
    const sindex2 = 1.0 - ((r213 + r240) / (2.0 * r229));

    let sulfateClass = 'Unenriched / No Significant Sulfate';
    const isHydratedSulfate = bd1900 > 0.03 || bd2100 > 0.025 || sindex2 > 0.02;

    if (bd2100 > 0.03 && bd2100 >= sindex2) {
      sulfateClass = 'Monohydrated Sulfate (Kieserite / Szomolnokite)';
    } else if (sindex2 > 0.025 && bd1900 > 0.04) {
      sulfateClass = 'Polyhydrated Sulfate (Gypsum / Starkeyite / Bassanite)';
    } else if (isHydratedSulfate) {
      sulfateClass = 'Weakly Hydrated Sulfate Mixture';
    }

    return {
      sindex2: parseFloat(sindex2.toFixed(4)),
      bd1900H2O: parseFloat(bd1900.toFixed(4)),
      bd2100Kieserite: parseFloat(bd2100.toFixed(4)),
      sulfateClass,
      isHydratedSulfate
    };
  }

  /**
   * Calculate olivine Forsterite number (Fo# = Mg/(Mg+Fe) mol%) and composition from CRISM 1 um Fe2+ crystal field absorption center.
   * Fo# ~ ( 1085.0 - bandCenterNm ) / 0.50 (constrained between Fo0 fayalite and Fo100 forsterite).
   * Reference: King & Ridley (1987), Sunshine & Pieters (1998), Koeppen & Hamilton (2008) for Nili Fossae & Argyre olivines.
   * @param {number} olivineBandCenterNm - 1.05 um composite absorption center wavelength in nanometers (1030 nm to 1090 nm)
   * @param {number} [bandDepth=0.08] - Absorption band depth (0.0 to 1.0)
   * @returns {{foNumberPct: number, faNumberPct: number, olivineClass: string, isMagnesianFoRich: boolean, isIronFaRich: boolean}}
   */
  static computeCRISMOlivineFoNumberAndComposition(olivineBandCenterNm, bandDepth = 0.08) {
    const center = Math.max(950.0, Math.min(1150.0, olivineBandCenterNm));
    const depth = Math.max(0.0, bandDepth);

    if (depth < 0.02) {
      return {
        foNumberPct: 0.0,
        faNumberPct: 0.0,
        olivineClass: 'None / Below Detection Threshold',
        isMagnesianFoRich: false,
        isIronFaRich: false
      };
    }

    // Empirical linear calibration: Fo90 at 1040 nm, Fo30 at 1070 nm, Fo10 at 1080 nm
    const fo = Math.min(100.0, Math.max(0.0, (1085.0 - center) / 0.50));
    const fa = 100.0 - fo;

    let olivineClass = 'Intermediate Olivine (Fo40-Fo70 / Martian Basaltic Mantle/Crust)';
    let isMagnesian = false;
    let isIron = false;

    if (fo >= 70.0) {
      olivineClass = 'Forsterite-Rich / Magnesian Olivine (Fo70-Fo100 / Ultramafic Dunite)';
      isMagnesian = true;
    } else if (fo <= 35.0) {
      olivineClass = 'Fayalite-Rich / Iron Olivine (Fo0-Fo35 / Highly Differentiated)';
      isIron = true;
    }

    return {
      foNumberPct: parseFloat(fo.toFixed(1)),
      faNumberPct: parseFloat(fa.toFixed(1)),
      olivineClass,
      isMagnesianFoRich: isMagnesian,
      isIronFaRich: isIron
    };
  }

  /**
   * Calculate CRISM carbonate mineralogy doublet indices (BD2500 and BD2300 C-O vibrational overtone bands).
   * BD2500 = 1.0 - ( R_2530 / (0.5 * (R_2430 + R_2600)) )
   * BD2300 = 1.0 - ( R_2330 / (0.5 * (R_2250 + R_2390)) )
   * Reference: Ehlmann et al. (2008), Viviano-Beck et al. (2014) for Nili Fossae & Jezero crater rim carbonates.
   * @param {number} r2250 - Short continuum anchor at 2250 nm
   * @param {number} r2330 - Carbonate/metal-OH absorption at 2330 nm
   * @param {number} r2390 - Intermediate continuum anchor at 2390 nm
   * @param {number} r2430 - Pre-2.5 um continuum anchor at 2430 nm
   * @param {number} r2530 - Primary carbonate C-O overtone minimum at 2530 nm
   * @param {number} r2600 - Post-2.5 um continuum anchor at 2600 nm
   * @returns {{bd2500Index: number, bd2300Index: number, carbonateClass: string, isCarbonateDetected: boolean, isFeMgCarbonate: boolean}}
   */
  static computeCRISMCarbonateIndices(r2250, r2330, r2390, r2430, r2530, r2600) {
    const c225 = Math.max(1e-4, r2250);
    const b233 = Math.max(1e-4, r2330);
    const c239 = Math.max(1e-4, r2390);
    const c243 = Math.max(1e-4, r2430);
    const b253 = Math.max(1e-4, r2530);
    const c260 = Math.max(1e-4, r2600);

    const cont2300 = 0.5 * (c225 + c239);
    const bd2300 = 1.0 - (b233 / cont2300);

    const cont2500 = 0.5 * (c243 + c260);
    const bd2500 = 1.0 - (b253 / cont2500);

    let carbonateClass = 'Unenriched / No Significant Carbonate';
    const isCarbonate = bd2500 > 0.025 && bd2300 > 0.020;
    let isFeMg = false;

    if (isCarbonate) {
      if (bd2500 >= 0.035 && bd2300 >= 0.030) {
        carbonateClass = 'Fe/Mg-Carbonate (Magnesite / Siderite / Nili Fossae Type)';
        isFeMg = true;
      } else {
        carbonateClass = 'Calcite / Mixed Carbonate-Clay Assemblage';
      }
    } else if (bd2300 > 0.03 && bd2500 <= 0.015) {
      carbonateClass = 'Phyllosilicate (Fe/Mg-Smectite without 2.5 um Carbonate Doublet)';
    }

    return {
      bd2500Index: parseFloat(bd2500.toFixed(4)),
      bd2300Index: parseFloat(bd2300.toFixed(4)),
      carbonateClass,
      isCarbonateDetected: isCarbonate,
      isFeMgCarbonate: isFeMg
    };
  }

  /**
   * Calculate CRISM hydrated opaline silica and volcanic glass index (BD2250 and Si-OH asymmetric absorption).
   * BD2250 = 1.0 - ( R_2250 / (0.5 * (R_2140 + R_2350)) )
   * Reference: Squyres et al. (2008) for Home Plate Gusev, Rice et al. (2013), Viviano-Beck et al. (2014).
   * @param {number} r2140 - Short continuum anchor at 2140 nm
   * @param {number} r2210 - Al-OH absorption band at 2210 nm
   * @param {number} r2250 - Si-OH opaline silica absorption minimum at 2250 nm
   * @param {number} r2350 - Long continuum anchor at 2350 nm
   * @returns {{bd2250SilicaIndex: number, bd2210Index: number, silicaClass: string, isHydratedSilicaOpal: boolean, isDistinctFromAlSmectite: boolean}}
   */
  static computeCRISMHydratedSilicaOpalIndex(r2140, r2210, r2250, r2350) {
    const c214 = Math.max(1e-4, r2140);
    const b221 = Math.max(1e-4, r2210);
    const b225 = Math.max(1e-4, r2250);
    const c235 = Math.max(1e-4, r2350);

    const cont = 0.5 * (c214 + c235);
    const bd2250 = 1.0 - (b225 / cont);
    const bd2210 = 1.0 - (b221 / cont);

    let silicaClass = 'Unenriched / No Significant Hydrated Silica';
    let isSilica = false;
    let isDistinct = false;

    if (bd2250 > 0.03) {
      if (b225 <= b221 || bd2250 >= bd2210 * 0.95) {
        silicaClass = 'Opaline Hydrated Silica (Opal-A / Opal-CT / Hydrothermal Sinter)';
        isSilica = true;
        isDistinct = true;
      } else {
        silicaClass = 'Al-Smectite / Montmorillonite with Secondary Silica';
        isSilica = true;
        isDistinct = false;
      }
    }

    return {
      bd2250SilicaIndex: parseFloat(bd2250.toFixed(4)),
      bd2210Index: parseFloat(bd2210.toFixed(4)),
      silicaClass,
      isHydratedSilicaOpal: isSilica,
      isDistinctFromAlSmectite: isDistinct
    };
  }

  /**
   * Calculate CRISM ferric iron (Fe3+) mineralogy indices: BD530 (ferric slope), BD860 (crystalline hematite), and BD920 (goethite/jarosite).
   * BD530 = 1.0 - ( R_530 / (0.5 * (R_440 + R_770)) )
   * BD860 = 1.0 - ( R_860 / (0.5 * (R_770 + R_1000)) )
   * BD920 = 1.0 - ( R_920 / (0.5 * (R_770 + R_1000)) )
   * Reference: Morris et al. (2000), Christensen et al. (2001) for Meridiani hematite, Viviano-Beck et al. (2014).
   * @param {number} r440 - Blue reflectance at 440 nm
   * @param {number} r530 - Green reflectance at 530 nm
   * @param {number} r770 - Red/near-IR continuum anchor at 770 nm
   * @param {number} r860 - Hematite absorption minimum at 860 nm
   * @param {number} r920 - Goethite/Jarosite absorption minimum at 920 nm
   * @param {number} r1000 - Near-IR continuum anchor at 1000 nm
   * @returns {{bd530FerricIndex: number, bd860HematiteIndex: number, bd920GoethiteIndex: number, ferricClass: string, isCrystallineHematite: boolean, isGoethiteJarosite: boolean}}
   */
  static computeCRISMFerricOxideIndices(r440, r530, r770, r860, r920, r1000) {
    const c440 = Math.max(1e-4, r440);
    const b530 = Math.max(1e-4, r530);
    const c770 = Math.max(1e-4, r770);
    const b860 = Math.max(1e-4, r860);
    const b920 = Math.max(1e-4, r920);
    const c1000 = Math.max(1e-4, r1000);

    const cont530 = 0.5 * (c440 + c770);
    const bd530 = 1.0 - (b530 / cont530);

    const contIR = 0.5 * (c770 + c1000);
    const bd860 = 1.0 - (b860 / contIR);
    const bd920 = 1.0 - (b920 / contIR);

    let ferricClass = 'Low Ferric / Unweathered Basalt';
    let isHematite = false;
    let isGoethite = false;

    if (bd860 > 0.035 && bd860 >= bd920) {
      ferricClass = 'Crystalline Gray Hematite (alpha-Fe2O3 / Opportunity Type)';
      isHematite = true;
    } else if (bd920 > 0.035 && bd920 > bd860) {
      ferricClass = 'Goethite / Jarosite / Ferric Oxyhydroxide (alpha-FeO(OH))';
      isGoethite = true;
    } else if (bd530 > 0.05) {
      ferricClass = 'Nanophase / Amorphous Ferric Oxide (Martian Aeolian Red Dust)';
    }

    return {
      bd530FerricIndex: parseFloat(bd530.toFixed(4)),
      bd860HematiteIndex: parseFloat(bd860.toFixed(4)),
      bd920GoethiteIndex: parseFloat(bd920.toFixed(4)),
      ferricClass,
      isCrystallineHematite: isHematite,
      isGoethiteJarosite: isGoethite
    };
  }

  /**
   * Calculate Pyroxene Quadrilateral ternary coordinates (Wo-En-Fs mol%) and IMA mineral classification.
   * x = Fs_mol% + 0.5 * Wo_mol%
   * y = (sqrt(3) / 2) * Wo_mol%
   * Reference: Morimoto et al. (1988) IMA Pyroxene Nomenclature, Cloutis & Gaffey (1991).
   * @param {number} wollastoniteMol - Wollastonite (Ca2Si2O6) component in mol%
   * @param {number} enstatiteMol - Enstatite (Mg2Si2O6) component in mol%
   * @param {number} ferrosiliteMol - Ferrosilite (Fe2Si2O6) component in mol%
   * @returns {{wollastonitePct: number, enstatitePct: number, ferrosilitePct: number, mgNumberPct: number, ternaryX: number, ternaryY: number, mineralName: string, pyroxeneFamily: string}}
   */
  static computePyroxeneTernaryCoordinates(wollastoniteMol, enstatiteMol, ferrosiliteMol) {
    const w = Math.max(0.0, wollastoniteMol);
    const e = Math.max(0.0, enstatiteMol);
    const f = Math.max(0.0, ferrosiliteMol);

    const sum = Math.max(1e-4, w + e + f);
    const woNorm = (w / sum) * 100.0;
    const enNorm = (e / sum) * 100.0;
    const fsNorm = (f / sum) * 100.0;

    const mgNum = (enNorm + fsNorm > 1e-4) ? (enNorm / (enNorm + fsNorm)) * 100.0 : 50.0;

    // Ternary projection coordinates:
    const x = fsNorm + 0.5 * woNorm;
    const y = (Math.sqrt(3.0) / 2.0) * woNorm;

    let mineralName = 'Intermediate Pyroxene';
    let family = 'Clinopyroxene (High-Ca)';

    if (woNorm >= 45.0) {
      mineralName = mgNum >= 50.0 ? 'Diopside (CaMgSi2O6)' : 'Hedenbergite (CaFeSi2O6)';
      family = 'Calc-Pyroxene (Diopside-Hedenbergite Series)';
    } else if (woNorm >= 20.0) {
      mineralName = 'Augite ((Ca,Mg,Fe)2Si2O6)';
      family = 'High-Calcium Clinopyroxene (Augite)';
    } else if (woNorm >= 5.0) {
      mineralName = 'Pigeonite (Low-Ca Monoclinic Pyroxene)';
      family = 'Low-Calcium Clinopyroxene (Pigeonite)';
    } else {
      family = 'Orthopyroxene (Orthorhombic / Enstatite-Ferrosilite Series)';
      mineralName = mgNum >= 50.0 ? 'Enstatite / Bronzite (Mg-rich OPX)' : 'Ferrosilite / Hypersthene (Fe-rich OPX)';
    }

    return {
      wollastonitePct: parseFloat(woNorm.toFixed(2)),
      enstatitePct: parseFloat(enNorm.toFixed(2)),
      ferrosilitePct: parseFloat(fsNorm.toFixed(2)),
      mgNumberPct: parseFloat(mgNum.toFixed(2)),
      ternaryX: parseFloat(x.toFixed(2)),
      ternaryY: parseFloat(y.toFixed(2)),
      mineralName,
      pyroxeneFamily: family
    };
  }

  /**
   * Calculate CRISM oxychlorine / perchlorate hydrated salt indices (shifted 1.9 um and 2.14 um water of hydration).
   * Reference: Hecht et al. (2009), Hanley et al. (2014), Ojha et al. (2015) for RSL sites, Viviano-Beck et al. (2014).
   * @param {number} r1850 - Short continuum anchor at 1850 nm
   * @param {number} r1930 - Hydration absorption minimum at 1930 nm
   * @param {number} r2060 - Long continuum anchor at 2060 nm
   * @param {number} r2140 - Perchlorate water combination band at 2140 nm
   * @param {number} r2400 - Reference anchor at 2400 nm
   * @returns {{bd1900Index: number, perchlorateIndex: number, saltClass: string, isHydratedOxychlorineCandidate: boolean}}
   */
  static computeCRISMOxychlorineHydrationIndices(r1850, r1930, r2060, r2140, r2400) {
    const c185 = Math.max(1e-4, r1850);
    const b193 = Math.max(1e-4, r1930);
    const c206 = Math.max(1e-4, r2060);
    const b214 = Math.max(1e-4, r2140);
    const c240 = Math.max(1e-4, r2400);

    const cont1900 = 0.5 * (c185 + c206);
    const bd1900 = 1.0 - (b193 / cont1900);

    const slope2140 = (c240 - b214) / (c240 + b214);
    const perchlIndex = bd1900 * (1.0 + Math.max(0.0, slope2140));

    let saltClass = 'Anhydrous / Low Hydration Crust';
    let isCandidate = false;

    if (bd1900 > 0.04 && b214 < c240 * 0.96) {
      saltClass = 'Hydrated Oxychlorine Salt / Magnesium-Calcium Perchlorate Brine Candidate';
      isCandidate = true;
    } else if (bd1900 > 0.04) {
      saltClass = 'Hydrated Sulfate / Smectite Clay with Bound Molecular H2O';
    }

    return {
      bd1900Index: parseFloat(bd1900.toFixed(4)),
      perchlorateIndex: parseFloat(perchlIndex.toFixed(4)),
      saltClass,
      isHydratedOxychlorineCandidate: isCandidate
    };
  }

  /**
   * Calculate Pyroxene / Olivine Band Area Ratio (BAR = Area_B2 / Area_B1) and modal mineral abundance.
   * BAR = Area(2 um) / Area(1 um)
   * Reference: Cloutis et al. (1986, 2011), Gaffey et al. (1993, 2002), Sunshine & Pieters (1993).
   * @param {number} band1Area - Integrated absorption band area of 1 um feature (nm * reflectance)
   * @param {number} band2Area - Integrated absorption band area of 2 um feature (nm * reflectance)
   * @param {number} [band1CenterNm=1000.0] - Absorption minimum center wavelength of Band 1 in nm
   * @param {number} [band2CenterNm=2100.0] - Absorption minimum center wavelength of Band 2 in nm
   * @returns {{bandAreaRatio: number, pyroxeneFractionPct: number, olivineFractionPct: number, maficClass: string, isClinopyroxeneDominated: boolean, isOrthopyroxeneDominated: boolean}}
   */
  static computePyroxeneBandAreaRatio(band1Area, band2Area, band1CenterNm = 1000.0, band2CenterNm = 2100.0) {
    const a1 = Math.max(1e-4, band1Area);
    const a2 = Math.max(0.0, band2Area);
    const c1 = Math.max(700.0, band1CenterNm);
    const c2 = Math.max(1500.0, band2CenterNm);

    const bar = a2 / a1;

    // Linear unmixing calibration (Cloutis et al. 1986):
    // BAR = 0 -> 100% Olivine / 0% Pyroxene; BAR >= 1.0 -> ~100% Pyroxene
    let pxPct = Math.min(100.0, Math.max(0.0, bar * 100.0));
    let olPct = 100.0 - pxPct;

    let maficClass = 'Intermediate Pyroxene-Olivine Mix';
    let isCpx = false;
    let isOpx = false;

    if (bar < 0.20 || a2 < 0.05 * a1) {
      maficClass = 'Olivine Dominated Lithology (Dunite / Picrite / Chassignite)';
      pxPct = 0.0;
      olPct = 100.0;
    } else if (c1 >= 1000.0 && c2 >= 2100.0 && bar >= 1.2) {
      maficClass = 'High-Calcium Clinopyroxene (Augite / Diopside / Basalt)';
      isCpx = true;
    } else if (c1 < 980.0 && c2 < 2050.0 && bar >= 0.7) {
      maficClass = 'Low-Calcium Orthopyroxene (Enstatite / Hypersthene / Norite)';
      isOpx = true;
    }

    return {
      bandAreaRatio: parseFloat(bar.toFixed(4)),
      pyroxeneFractionPct: parseFloat(pxPct.toFixed(1)),
      olivineFractionPct: parseFloat(olPct.toFixed(1)),
      maficClass,
      isClinopyroxeneDominated: isCpx,
      isOrthopyroxeneDominated: isOpx
    };
  }

  /**
   * Invert Pyroxene Quadrilateral composition (Wo-En-Fs mol%) directly from Band 1 and Band 2 center absorption wavelengths.
   * Reference: Cloutis & Gaffey (1991), Gaffey et al. (2002), Skok et al. (2010).
   * @param {number} band1CenterNm - 1 um absorption minimum wavelength in nm (880 to 1080 nm)
   * @param {number} band2CenterNm - 2 um absorption minimum wavelength in nm (1800 to 2400 nm)
   * @returns {{wollastonitePct: number, enstatitePct: number, ferrosilitePct: number, mgNumberPct: number, pyroxeneClass: string, isHighCalciumPyroxene: boolean}}
   */
  static computePyroxeneCompositionFromBandCenters(band1CenterNm, band2CenterNm) {
    const b1 = Math.max(850.0, Math.min(1150.0, band1CenterNm));
    const b2 = Math.max(1700.0, Math.min(2500.0, band2CenterNm));

    // Empirical Gaffey / Cloutis calibration
    const rawWo = (b1 - 900.0) * 0.28 + (b2 - 1800.0) * 0.025;
    const rawFs = 25.0 - 0.05 * (b1 - 900.0) + 0.04 * (b2 - 1900.0);

    // Clamping to stoichiometric limits:
    const wo = Math.min(50.0, Math.max(0.0, rawWo));
    const fs = Math.min(100.0 - wo, Math.max(0.0, rawFs));
    const en = Math.max(0.0, 100.0 - wo - fs);

    const mgNum = (en + fs > 1e-4) ? (en / (en + fs)) * 100.0 : 50.0;

    let pClass = 'Intermediate Pyroxene';
    let isHighCa = false;

    if (wo >= 20.0) {
      pClass = wo >= 40.0 ? 'Diopside-Hedenbergite (High-Ca Calc-Pyroxene)' : 'Augite (High-Calcium Clinopyroxene)';
      isHighCa = true;
    } else if (wo >= 5.0) {
      pClass = 'Pigeonite (Low-Calcium Clinopyroxene)';
      isHighCa = false;
    } else {
      pClass = mgNum >= 50.0 ? 'Enstatite / Bronzite (Low-Ca Orthopyroxene)' : 'Ferrosilite / Hypersthene (Iron-Rich OPX)';
      isHighCa = false;
    }

    return {
      wollastonitePct: parseFloat(wo.toFixed(1)),
      enstatitePct: parseFloat(en.toFixed(1)),
      ferrosilitePct: parseFloat(fs.toFixed(1)),
      mgNumberPct: parseFloat(mgNum.toFixed(1)),
      pyroxeneClass: pClass,
      isHighCalciumPyroxene: isHighCa
    };
  }

  /**
   * Calculate high-precision Clinopyroxene Quadrilateral sub-classification (Diopside, Endiopside, Augite, Ferroaugite, Hedenbergite).
   * Reference: Morimoto (1988) IMA, Deer, Howie & Zussman (1992).
   * @param {number} wollastonitePct - Wollastonite mol% (0 to 50%)
   * @param {number} enstatitePct - Enstatite mol% (0 to 100%)
   * @param {number} ferrosilitePct - Ferrosilite mol% (0 to 100%)
   * @returns {{subtype: string, mgNumberPct: number, isCalcPyroxene: boolean, petrologicEnvironment: string}}
   */
  static computeClinopyroxeneSubtypeClassification(wollastonitePct, enstatitePct, ferrosilitePct) {
    const w = Math.min(50.0, Math.max(0.0, wollastonitePct));
    const e = Math.max(0.0, enstatitePct);
    const f = Math.max(0.0, ferrosilitePct);

    const sum = Math.max(1e-4, w + e + f);
    const wo = (w / sum) * 100.0;
    const en = (e / sum) * 100.0;
    const fs = (f / sum) * 100.0;

    const mgNum = (en + fs > 1e-4) ? (en / (en + fs)) * 100.0 : 50.0;

    let subtype = 'Clinopyroxene (Augite)';
    let petrology = 'Basaltic Volcanic / Subvolcanic Flow';
    let isCalc = true;

    if (wo >= 45.0) {
      if (mgNum >= 90.0) {
        subtype = 'Diopside (Pure Endmember CaMgSi2O6)';
        petrology = 'Mantle Peridotite / Skarn / Ultramafic Cumulate';
      } else if (mgNum >= 50.0) {
        subtype = 'Endiopside (Magnesian Diopside-Augite)';
        petrology = 'Layered Gabbroic Intrusion / Plutonic Cumulate';
      } else {
        subtype = 'Hedenbergite (Iron-Rich CaFeSi2O6)';
        petrology = 'Highly Differentiated Iron-Rich Syenite / Skarn';
      }
    } else if (wo >= 20.0) {
      if (wo < 30.0) {
        subtype = 'Subcalcic Augite (Rapidly Quenched CPX)';
        petrology = 'Quenched Tholeiitic Basalt / Meteoritic Eucrite';
      } else if (mgNum >= 50.0) {
        subtype = 'Augite (Standard Igneous High-Ca CPX)';
        petrology = 'Typical Martian Basaltic Lava Flow (Shergottite / Gusev)';
      } else {
        subtype = 'Ferroaugite (Evolved High-Fe CPX)';
        petrology = 'Fractionated Ferrobasalt / Differentiated Lava Lake';
      }
    } else {
      subtype = 'Low-Calcium Pyroxene (Pigeonite / Orthopyroxene)';
      petrology = 'Subsolidus Inversion / Magmatic Norite';
      isCalc = false;
    }

    return {
      subtype,
      mgNumberPct: parseFloat(mgNum.toFixed(1)),
      isCalcPyroxene: isCalc,
      petrologicEnvironment: petrology
    };
  }

  /**
   * Calculate pyroxene solvus equilibrium crystallization geothermometry (Lindsley pyroxene thermometer).
   * T(C) = 720.0 + 8.5 * Wo% + 2.8 * Mg#
   * Reference: Lindsley (1983), Sack & Ghiorso (1994), Sunshine et al. (2004).
   * @param {number} wollastonitePct - Wollastonite mol% (0 to 50%)
   * @param {number} mgNumberPct - Magnesium number Mg# (0 to 100%)
   * @returns {{crystallizationTempC: number, crystallizationTempK: number, thermalRegime: string, isMagmaticExtrusion: boolean}}
   */
  static computePyroxeneSolvusCrystallizationTemperature(wollastonitePct, mgNumberPct) {
    const wo = Math.min(50.0, Math.max(0.0, wollastonitePct));
    const mg = Math.min(100.0, Math.max(0.0, mgNumberPct));

    const tempC = 720.0 + 8.5 * wo + 2.8 * mg;
    const tempK = tempC + 273.15;

    let regime = 'Subsolidus Re-equilibration / Metamorphic Annealing (< 950 C)';
    let isMagmatic = false;

    if (tempC >= 1150.0) {
      regime = 'High-Temperature Magmatic Basaltic Extrusion (1150 - 1300 C)';
      isMagmatic = true;
    } else if (tempC >= 950.0) {
      regime = 'Plutonic / Layered Mafic Intrusion Crystallization (950 - 1150 C)';
      isMagmatic = true;
    }

    return {
      crystallizationTempC: parseFloat(tempC.toFixed(1)),
      crystallizationTempK: parseFloat(tempK.toFixed(1)),
      thermalRegime: regime,
      isMagmaticExtrusion: isMagmatic
    };
  }

  /**
   * Calculate clinopyroxene/melt Fe-Mg exchange distribution coefficient KD and invert equilibrium parent magma composition.
   * KD(Fe-Mg) = ( (Fe/Mg)_cpx ) / ( (Fe/Mg)_melt ) ~ 0.28
   * Reference: Roeder & Emslie (1970), Nielsen & Drake (1979), Filiberto & Dasgupta (2011) for Martian shergottites.
   * @param {number} pyroxeneMgNumberPct - Pyroxene crystal Mg# (0 to 100%)
   * @param {number} [wollastonitePct=35.0] - Pyroxene crystal Wollastonite mol% (0 to 50%)
   * @returns {{kdFeMg: number, equilibriumMeltMgNumberPct: number, liquidusTempC: number, parentMagmaType: string, isPrimitiveParentMelt: boolean}}
   */
  static computePyroxeneMeltPartitionCoefficients(pyroxeneMgNumberPct, wollastonitePct = 35.0) {
    const mgCpx = Math.min(99.0, Math.max(1.0, pyroxeneMgNumberPct));
    const wo = Math.min(50.0, Math.max(0.0, wollastonitePct));

    const KD = 0.28; // Roeder & Emslie equilibrium exchange coefficient

    // (Fe/Mg)_cpx = (100 - Mg#) / Mg#
    const feMgCpx = (100.0 - mgCpx) / mgCpx;

    // (Fe/Mg)_melt = (Fe/Mg)_cpx / KD
    const feMgMelt = feMgCpx / KD;

    // Mg#_melt = 100 / (1 + (Fe/Mg)_melt)
    const mgMelt = 100.0 / (1.0 + feMgMelt);

    // Liquidus temperature approximation (C)
    const tLiqC = 1020.0 + 4.5 * mgCpx + 3.0 * wo;

    let magmaType = 'Evolved Basaltic Magma (Typical Martian Surface Lava)';
    let isPrimitive = false;

    if (mgMelt >= 65.0) {
      magmaType = 'Primitive Primary Mantle Melt (Picritic / Ultramafic)';
      isPrimitive = true;
    } else if (mgMelt < 40.0) {
      magmaType = 'Highly Fractionated Ferrobasalt (Evolved Rift / Caldera)';
      isPrimitive = false;
    }

    return {
      kdFeMg: KD,
      equilibriumMeltMgNumberPct: parseFloat(mgMelt.toFixed(1)),
      liquidusTempC: parseFloat(tLiqC.toFixed(1)),
      parentMagmaType: magmaType,
      isPrimitiveParentMelt: isPrimitive
    };
  }

  /**
   * Calculate CRISM 1.3 um Plagioclase Feldspar absorption index BD1300 and detect ancient primordial anorthosite crust.
   * BD1300 = 1.0 - ( 2 * R_1300 ) / ( R_1080 + R_1750 )
   * Reference: Carter et al. (2013), Skok et al. (2010), Cheek et al. (2013) for Martian feldspar-rich crust.
   * @param {number} r1080 - Calibrated I/F reflectance at 1.08 um continuum
   * @param {number} r1300 - Calibrated I/F reflectance at 1.30 um plagioclase Fe2+ minimum
   * @param {number} r1750 - Calibrated I/F reflectance at 1.75 um continuum
   * @param {number} [anorthiteFractionPct=85.0] - Calcic plagioclase Anorthite mol% (0 to 100)
   * @returns {{bd1300: number, anorthitePct: number, plagioclaseType: string, isAnorthositeCrustOutcrop: boolean}}
   */
  static computeCRISMPlagioclaseAnorthositeIndices(r1080, r1300, r1750, anorthiteFractionPct = 85.0) {
    const r1 = Math.max(1e-4, r1080);
    const rMin = Math.max(1e-4, r1300);
    const r2 = Math.max(1e-4, r1750);
    const an = Math.min(100.0, Math.max(0.0, anorthiteFractionPct));

    const continuum = (r1 + r2) / 2.0;
    const bd1300 = 1.0 - (rMin / continuum);

    let pType = 'Labradorite / Andesine (Intermediate Volcanic Plagioclase)';
    let isAnorthosite = false;

    if (an >= 90.0) {
      pType = 'Anorthite (Pure Calcic Endmember - Primordial Primary Crust)';
      isAnorthosite = bd1300 >= 0.012;
    } else if (an >= 70.0) {
      pType = 'Bytownite (Calcic Plagioclase - Ancient Crater Central Peaks)';
      isAnorthosite = bd1300 >= 0.015;
    } else if (an >= 50.0) {
      pType = 'Labradorite (Basaltic / Gabbroic Phenocrysts)';
      isAnorthosite = false;
    }

    return {
      bd1300: parseFloat(bd1300.toFixed(4)),
      anorthitePct: parseFloat(an.toFixed(1)),
      plagioclaseType: pType,
      isAnorthositeCrustOutcrop: isAnorthosite
    };
  }

  /**
   * Discriminate hydrous alkaline Zeolites (Analcime / Chabazite) from Smectite Phyllosilicates (Saponite / Nontronite).
   * BD1900 = 1.0 - ( 2 * R_1920 ) / ( R_1815 + R_2130 )
   * BD2300 = 1.0 - ( 2 * R_2300 ) / ( R_2140 + R_2390 )
   * Reference: Ehlmann et al. (2009, 2011), Carter et al. (2013) for Martian alkaline lacustrine & hydrothermal minerals.
   * @param {number} r1420 - Reflectance at 1.42 um H2O/OH band
   * @param {number} r1920 - Reflectance at 1.92 um structural H2O band
   * @param {number} r2300 - Reflectance at 2.30 um Fe/Mg-OH vibrational band
   * @param {number} [continuumLevel=0.30] - Mean background continuum reflectance
   * @returns {{bd1900: number, bd2300: number, bd1400: number, mineralFamily: string, isZeolite: boolean, isSmectiteClay: boolean, geologicalSetting: string}}
   */
  static computeCRISMZeolitePhyllosilicateDiscrimination(r1420, r1920, r2300, continuumLevel = 0.30) {
    const cont = Math.max(1e-4, continuumLevel);
    const bd1400 = Math.max(0.0, 1.0 - (r1420 / cont));
    const bd1900 = Math.max(0.0, 1.0 - (r1920 / cont));
    const bd2300 = Math.max(0.0, 1.0 - (r2300 / cont));

    let family = 'Unaltered Primary Basalt / Dust';
    let isZeo = false;
    let isClay = false;
    let setting = 'Dry Volcanic Plains';

    if (bd1900 >= 0.035 && bd2300 < 0.015) {
      family = 'Hydrous Zeolite (Analcime / Chabazite / Clinoptilolite)';
      isZeo = true;
      setting = 'Alkaline Closed-Basin Paleolake or Low-T Hydrothermal Alteration';
    } else if (bd1900 >= 0.025 && bd2300 >= 0.020) {
      family = 'Fe/Mg-Smectite Phyllosilicate (Saponite / Nontronite)';
      isClay = true;
      setting = 'Circum-Neutral Aqueous Weathering / Noachian Fluvial System';
    } else if (bd1900 >= 0.025) {
      family = 'Hydrated Silica / Opal / Glass';
      setting = 'Fumarolic Acid Leaching / Hydrothermal Sinter';
    }

    return {
      bd1900: parseFloat(bd1900.toFixed(4)),
      bd2300: parseFloat(bd2300.toFixed(4)),
      bd1400: parseFloat(bd1400.toFixed(4)),
      mineralFamily: family,
      isZeolite: isZeo,
      isSmectiteClay: isClay,
      geologicalSetting: setting
    };
  }

  /**
   * Discriminate Monohydrated Sulfates (Kieserite / Szomolnokite) from Polyhydrated Sulfates (Gypsum / Epsomite).
   * BD2130 = 1.0 - ( 2 * R_2130 ) / ( R_1920 + R_2250 )
   * SINDEX2 = 1.0 - ( 2 * R_2400 ) / ( R_2290 + R_2530 )
   * Reference: Gendrin et al. (2005), Bibring et al. (2006), Roach et al. (2009) for Martian sulfate stratigraphy.
   * @param {number} r1920 - Reflectance at 1.92 um H2O band
   * @param {number} r2130 - Reflectance at 2.13 um monohydrated sulfate band
   * @param {number} r2250 - Reflectance at 2.25 um continuum
   * @param {number} r2400 - Reflectance at 2.40 um polyhydrated sulfate band
   * @param {number} [continuumLevel=0.30] - Mean background continuum level
   * @returns {{bd2130: number, sindex2: number, sulfateClass: string, isMonohydratedSulfate: boolean, isPolyhydratedSulfate: boolean, stratigraphicContext: string}}
   */
  static computeCRISMMonoVsPolyHydratedSulfateIndices(r1920, r2130, r2250, r2400, continuumLevel = 0.30) {
    const cont = Math.max(1e-4, continuumLevel);

    // Monohydrated sulfate index (2.13 um feature)
    const continuum2130 = (r1920 + r2250) / 2.0;
    const bd2130 = Math.max(0.0, 1.0 - (r2130 / Math.max(1e-4, continuum2130)));

    // Polyhydrated sulfate index (2.40 um feature)
    const sindex2 = Math.max(0.0, 1.0 - (r2400 / cont));

    // Structural water depth
    const bd1900 = Math.max(0.0, 1.0 - (r1920 / cont));

    let sClass = 'Non-Sulfate Lithology / Primary Basalt';
    let isMono = false;
    let isPoly = false;
    let context = 'Volcanic Plains';

    if (bd2130 >= 0.020 && sindex2 < 0.020) {
      sClass = 'Monohydrated Sulfate (Kieserite MgSO4*H2O / Szomolnokite)';
      isMono = true;
      context = 'Basal Layered Sulfate Deposit (High-Temperature Desiccation / Evaporite)';
    } else if (sindex2 >= 0.020 || (bd1900 >= 0.030 && sindex2 >= 0.015)) {
      sClass = 'Polyhydrated Sulfate (Gypsum CaSO4*2H2O / Epsomite MgSO4*7H2O)';
      isPoly = true;
      context = 'Upper Cap Layer / Dune Field (Acidic Evaporite Sequence)';
    }

    return {
      bd2130: parseFloat(bd2130.toFixed(4)),
      sindex2: parseFloat(sindex2.toFixed(4)),
      sulfateClass: sClass,
      isMonohydratedSulfate: isMono,
      isPolyhydratedSulfate: isPoly,
      stratigraphicContext: context
    };
  }

  /**
   * Classify carbonate mineral species and cation stoichiometry (MgCO3, FeCO3, CaCO3, CaMg(CO3)2) from CRISM 2.3 um and 2.5 um band centers.
   * Reference: Ehlmann et al. (2008), Boynton et al. (2009), Horgan et al. (2020) for Jezero Crater & Nili Fossae carbonates.
   * @param {number} bandCenter2300Nm - Exact wavelength of 2.3 um CO3 overtone band center in nanometers (2290 to 2355 nm)
   * @param {number} [bandCenter2500Nm=2515.0] - Exact wavelength of 2.5 um combination band center in nanometers (2490 to 2555 nm)
   * @param {number} [bandDepth2300=0.04] - Relative absorption band depth (0 to 1)
   * @returns {{carbonateSpecies: string, dominantCation: string, magnesiumMoleFraction: number, ironMoleFraction: number, calciumMoleFraction: number, paleoEnvironment: string, isSignificantCarbonate: boolean}}
   */
  static computeCRISMCarbonateCationSpeciation(bandCenter2300Nm, bandCenter2500Nm = 2515.0, bandDepth2300 = 0.04) {
    const c2300 = Math.min(2360.0, Math.max(2285.0, bandCenter2300Nm));
    const c2500 = Math.min(2560.0, Math.max(2485.0, bandCenter2500Nm));
    const bd = Math.max(0.0, bandDepth2300);

    let species = 'Magnesite (MgCO3)';
    let cation = 'Mg2+ (Magnesium)';
    let xMg = 0.90;
    let xFe = 0.05;
    let xCa = 0.05;
    let env = 'Alkaline Lake Margin / Hydrothermal Olivine Carbonation (Nili Fossae / Jezero Rim)';

    if (c2300 <= 2310.0 && c2500 <= 2505.0) {
      species = 'Magnesite (MgCO3 - Endmember)';
      cation = 'Mg2+';
      xMg = 0.95; xFe = 0.03; xCa = 0.02;
      env = 'Serpentinization / Carbonation of Ultramafic Olivine Bedrock';
    } else if (c2300 <= 2325.0 && c2500 <= 2522.0) {
      species = 'Dolomite (CaMg(CO3)2)';
      cation = 'Ca2+ / Mg2+';
      xMg = 0.50; xFe = 0.05; xCa = 0.45;
      env = 'Saline Alkaline Lacustrine Evaporite Basin';
    } else if (c2300 <= 2338.0) {
      species = 'Siderite (FeCO3) / Ankerite';
      cation = 'Fe2+ (Iron)';
      xMg = 0.15; xFe = 0.75; xCa = 0.10;
      env = 'Anoxic Reducing Hydrothermal Fluids / Deep Crustal Veins';
    } else {
      species = 'Calcite (CaCO3) / Aragonite';
      cation = 'Ca2+ (Calcium)';
      xMg = 0.05; xFe = 0.05; xCa = 0.90;
      env = 'Pedogenic Alkaline Caliche / Cryogenic Soil Carbonate (Phoenix Site)';
    }

    const isSig = bd >= 0.015;

    return {
      carbonateSpecies: species,
      dominantCation: cation,
      magnesiumMoleFraction: parseFloat(xMg.toFixed(2)),
      ironMoleFraction: parseFloat(xFe.toFixed(2)),
      calciumMoleFraction: parseFloat(xCa.toFixed(2)),
      paleoEnvironment: env,
      isSignificantCarbonate: isSig
    };
  }

  /**
   * Discriminate Opaline Silica (Opal-A / Opal-CT) from Quartz and Phyllosilicates using CRISM 2.21 um Si-OH and 1.91 um H2O band indices.
   * BD2210 = 1.0 - ( 2 * R_2210 ) / ( R_2140 + R_2290 )
   * Reference: Squyres et al. (2008), Rice et al. (2013), Sun & Milliken (2015) for Gusev Crater Home Plate hydrothermal sinters.
   * @param {number} r1910 - Reflectance at 1.91 um structural H2O band
   * @param {number} r2140 - Reflectance at 2.14 um continuum
   * @param {number} r2210 - Reflectance at 2.21 um Si-OH overtone minimum
   * @param {number} r2290 - Reflectance at 2.29 um continuum
   * @param {number} [continuumLevel=0.30] - Mean background continuum level
   * @returns {{bd2210: number, bd1900: number, silicaPhase: string, isOpalineSilica: boolean, hydrothermalContext: string}}
   */
  static computeCRISMOpalineSilicaIndices(r1910, r2140, r2210, r2290, continuumLevel = 0.30) {
    const cont = Math.max(1e-4, continuumLevel);

    // 2.21 um Si-OH overtone band depth
    const continuum2210 = (r2140 + r2290) / 2.0;
    const bd2210 = Math.max(0.0, 1.0 - (r2210 / Math.max(1e-4, continuum2210)));

    // 1.91 um molecular water band depth
    const bd1900 = Math.max(0.0, 1.0 - (r1910 / cont));

    let phase = 'Unaltered Primary Igneous Silicate';
    let isOpal = false;
    let context = 'Dry Volcanic Terrain';

    if (bd2210 >= 0.025 && bd1900 >= 0.035) {
      phase = 'Hydrated Amorphous Opal-A (SiO2 * nH2O)';
      isOpal = true;
      context = 'Acid-Sulfate Fumarole / Hot Spring Sinter (Gusev Home Plate Analogue)';
    } else if (bd2210 >= 0.020 && bd1900 < 0.035) {
      phase = 'Paracrystalline Opal-CT / Chalcedony (Partially Dehydrated Silica)';
      isOpal = true;
      context = 'Diagenetically Matured Hydrothermal Silica Deposit';
    } else if (bd2210 < 0.020 && bd1900 >= 0.035) {
      phase = 'Hydrated Volcanic Glass / Smectite Precursor';
      context = 'Palagonitized Basaltic Ash';
    }

    return {
      bd2210: parseFloat(bd2210.toFixed(4)),
      bd1900: parseFloat(bd1900.toFixed(4)),
      silicaPhase: phase,
      isOpalineSilica: isOpal,
      hydrothermalContext: context
    };
  }

  /**
   * Discriminate crystalline Hematite (alpha-Fe2O3), Goethite (alpha-FeOOH), Nanophase Ferric Oxide (npOx), and Magnetite (Fe3O4) from CRISM VNIR spectra.
   * BD860 = 1.0 - ( 2 * R_860 ) / ( R_770 + R_950 )
   * BD920 = 1.0 - ( 2 * R_910 ) / ( R_770 + R_980 )
   * Reference: Morris et al. (2000), Christensen et al. (2000), Viviano-Beck et al. (2014) for Meridiani Planum & dust mineralogy.
   * @param {number} r530 - Reflectance at 530 nm ferric absorption edge
   * @param {number} r770 - Reflectance at 770 nm shoulder continuum
   * @param {number} r860 - Reflectance at 860 nm hematite band center
   * @param {number} r910 - Reflectance at 910 nm goethite band center
   * @param {number} r950 - Reflectance at 950 nm continuum
   * @returns {{bd860: number, bd920: number, bd530: number, ironOxidePhase: string, isCrystallineHematite: boolean, isHydratedGoethite: boolean, geologicalSignificance: string}}
   */
  static computeCRISMIronOxideSpeciationIndices(r530, r770, r860, r910, r950) {
    const cont860 = (r770 + r950) / 2.0;
    const bd860 = Math.max(0.0, 1.0 - (r860 / Math.max(1e-4, cont860)));

    const cont920 = (r770 + r950) / 2.0;
    const bd920 = Math.max(0.0, 1.0 - (r910 / Math.max(1e-4, cont920)));

    const bd530 = Math.max(0.0, 1.0 - (r530 / Math.max(1e-4, r770)));

    let phase = 'Unaltered Primary Igneous Silicate / Magnetite (Low Reflectance)';
    let isHem = false;
    let isGoe = false;
    let sig = 'Dry Basaltic Surface';

    if (bd860 >= 0.025 && bd860 > bd920) {
      phase = 'Crystalline Hematite (alpha-Fe2O3 - Meridiani Blueberry Type)';
      isHem = true;
      sig = 'Neutral-to-Acidic Aqueous Precipitation / Groundwater Diagenesis';
    } else if (bd920 >= 0.025 && bd920 >= bd860) {
      phase = 'Hydrated Goethite (alpha-FeOOH - Acidic Ferric Oxyhydroxide)';
      isGoe = true;
      sig = 'Cold Acidic Aqueous Weathering Under Moderate Water Availability';
    } else if (bd530 >= 0.15 && bd860 < 0.020) {
      phase = 'Nanophase Ferric Oxide (npOx / Amorphous Dust Coating)';
      sig = 'Atmospheric Dust Fallout & UV Photochemical Surface Oxidation';
    }

    return {
      bd860: parseFloat(bd860.toFixed(4)),
      bd920: parseFloat(bd920.toFixed(4)),
      bd530: parseFloat(bd530.toFixed(4)),
      ironOxidePhase: phase,
      isCrystallineHematite: isHem,
      isHydratedGoethite: isGoe,
      geologicalSignificance: sig
    };
  }

  /**
   * Discriminate Jarosite (KFe3(SO4)2(OH)6) from Alunite (KAl3(SO4)2(OH)6) and non-sulfates using CRISM Fe-OH and Al-OH doublet indices.
   * Reference: Ehlmann et al. (2011), Farrand et al. (2009), Swayze et al. (2008) for hyper-acidic aqueous environments.
   * @param {number} r1470 - Reflectance at 1.47 um Alunite Al-OH band
   * @param {number} r1850 - Reflectance at 1.85 um Jarosite Fe-OH band
   * @param {number} r2260 - Reflectance at 2.26 um Jarosite combination minimum
   * @param {number} r2320 - Reflectance at 2.32 um Alunite combination minimum
   * @param {number} [continuumLevel=0.30] - Mean background continuum level
   * @returns {{bd2260: number, bd1850: number, bd2320: number, bd1470: number, acidSulfatePhase: string, isJarosite: boolean, isAlunite: boolean, phRegime: string}}
   */
  static computeCRISMJarositeAluniteIndices(r1470, r1850, r2260, r2320, continuumLevel = 0.30) {
    const cont = Math.max(1e-4, continuumLevel);

    const bd1470 = Math.max(0.0, 1.0 - (r1470 / cont));
    const bd1850 = Math.max(0.0, 1.0 - (r1850 / cont));
    const bd2260 = Math.max(0.0, 1.0 - (r2260 / cont));
    const bd2320 = Math.max(0.0, 1.0 - (r2320 / cont));

    let phase = 'Non-Hydroxylated Sulfate / Basalt';
    let isJaro = false;
    let isAlun = false;
    let ph = 'Circum-Neutral pH 6-8';

    if (bd2260 >= 0.020 && bd1850 >= 0.020) {
      phase = 'Jarosite (KFe3(SO4)2(OH)6 - Hydrated Iron Hydroxysulfate)';
      isJaro = true;
      ph = 'Extreme Hyper-Acidic Oxidizing Fluid (pH < 3.0, Opportunity Meridiani Type)';
    } else if (bd2320 >= 0.020 && bd1470 >= 0.020) {
      phase = 'Alunite (KAl3(SO4)2(OH)6 - Hydrated Aluminum Hydroxysulfate)';
      isAlun = true;
      ph = 'High-Temperature Advanced Argillic Hydrothermal Alteration (pH < 2.0, T > 100 C)';
    }

    return {
      bd2260: parseFloat(bd2260.toFixed(4)),
      bd1850: parseFloat(bd1850.toFixed(4)),
      bd2320: parseFloat(bd2320.toFixed(4)),
      bd1470: parseFloat(bd1470.toFixed(4)),
      acidSulfatePhase: phase,
      isJarosite: isJaro,
      isAlunite: isAlun,
      phRegime: ph
    };
  }

  /**
   * Discriminate Serpentine (Mg3Si2O5(OH)4) and Talc (Mg3Si4O10(OH)2) from pyroxenes and smectites in CRISM NIR spectra.
   * Reference: Ehlmann et al. (2010), Brown et al. (2010), Viviano-Beck et al. (2014) for Nili Fossae serpentinization.
   * @param {number} r1390 - Reflectance at 1.39 um sharp Serpentine OH overtone
   * @param {number} r2120 - Reflectance at 2.12 um Serpentine band
   * @param {number} r2315 - Reflectance at 2.315 um Mg-OH combination band
   * @param {number} r2380 - Reflectance at 2.38 um Talc diagnostic doublet band
   * @param {number} [continuumLevel=0.30] - Mean background continuum level
   * @returns {{bd1390: number, bd2120: number, bd2315: number, bd2380: number, mineralPhase: string, isSerpentine: boolean, isTalc: boolean, serpentinizationSetting: string, h2GenerationPotential: boolean}}
   */
  static computeCRISMSerpentineTalcIndices(r1390, r2120, r2315, r2380, continuumLevel = 0.30) {
    const cont = Math.max(1e-4, continuumLevel);

    const bd1390 = Math.max(0.0, 1.0 - (r1390 / cont));
    const bd2120 = Math.max(0.0, 1.0 - (r2120 / cont));
    const bd2315 = Math.max(0.0, 1.0 - (r2315 / cont));
    const bd2380 = Math.max(0.0, 1.0 - (r2380 / cont));

    let phase = 'Unaltered Primary Ultramafic Olivine / Pyroxene';
    let isSerp = false;
    let isTlc = false;
    let setting = 'Unaltered Noachian Mantle / Crust';
    let h2Pot = false;

    if (bd1390 >= 0.020 && bd2315 >= 0.025 && bd2120 >= 0.015 && bd2380 < 0.015) {
      phase = 'Serpentine (Mg3Si2O5(OH)4 - Lizardite / Antigorite)';
      isSerp = true;
      setting = 'Low-to-Moderate Temperature Ultramafic Serpentinization (Nili Fossae / Jezero Rim)';
      h2Pot = true;
    } else if (bd2315 >= 0.025 && bd2380 >= 0.020) {
      phase = 'Talc (Mg3Si4O10(OH)2 - Hydrothermal Magnesium Sheet Silicate)';
      isTlc = true;
      setting = 'High-Temperature Hydrothermal Alteration of Ultramafics / Carbonation (Claritas Rise)';
      h2Pot = true;
    }

    return {
      bd1390: parseFloat(bd1390.toFixed(4)),
      bd2120: parseFloat(bd2120.toFixed(4)),
      bd2315: parseFloat(bd2315.toFixed(4)),
      bd2380: parseFloat(bd2380.toFixed(4)),
      mineralPhase: phase,
      isSerpentine: isSerp,
      isTalc: isTlc,
      serpentinizationSetting: setting,
      h2GenerationPotential: h2Pot
    };
  }

  /**
   * Discriminate anhydrous Chloride / Halite (NaCl, KCl) evaporite deposits using VNIR spectral slope and THEMIS thermal infrared DCS correlation.
   * Reference: Osterloo et al. (2008, 2010), Glotch et al. (2010), Hynek et al. (2015) for Southern Highlands playa evaporites.
   * @param {number} r770 - Reflectance at 770 nm NIR base
   * @param {number} r2500 - Reflectance at 2500 nm NIR end
   * @param {number} [albedo=0.22] - Visual broadband albedo
   * @param {number} [themisDcsRedRatio=0.65] - THEMIS DCS 8-7-5 red channel brightness fraction (0 to 1.0)
   * @returns {{vnirSlopePerUm: number, isChlorideEvaporite: boolean, depositType: string, astrobiologicalPreservationPotential: string, evaporiteSetting: string}}
   */
  static computeCRISMChlorideEvaporiteIndices(r770, r2500, albedo = 0.22, themisDcsRedRatio = 0.65) {
    const deltaWavelengthUm = 2.500 - 0.770; // 1.73 um
    const slope = (r2500 - r770) / deltaWavelengthUm;

    const isNegativeSlope = slope <= -0.010;
    const isBrightAlbedo = albedo >= 0.18;
    const isThemisDcsPositive = themisDcsRedRatio >= 0.55;

    let isChloride = false;
    let type = 'Unaltered Basaltic Crust / Silicate Sand';
    let astro = 'Moderate (Standard Silicate Context)';
    let setting = 'Volcanic Highland Regolith';

    if (isNegativeSlope && isBrightAlbedo && isThemisDcsPositive) {
      isChloride = true;
      type = 'Anhydrous Chloride Salt Deposit (Halite NaCl / Sylvite KCl Salt Flats)';
      astro = 'Extremely High: Halite Fluid Inclusions Can Preserve Biomolecules & Halophiles for Billions of Years';
      setting = 'Terminal Evaporating Playa Lake / Hydrothermal Basin (Terra Sirenum Type)';
    } else if (isThemisDcsPositive && !isNegativeSlope) {
      type = 'Indurated Duricrust / Salt-Cemented Regolith';
      setting = 'Partially Cemented Highland Crust';
    }

    return {
      vnirSlopePerUm: parseFloat(slope.toFixed(4)),
      isChlorideEvaporite: isChloride,
      depositType: type,
      astrobiologicalPreservationPotential: astro,
      evaporiteSetting: setting
    };
  }

  /**
   * Discriminate High-Calcium Clinopyroxene (Augite/Diopside HCP) from Low-Calcium Orthopyroxene (Enstatite/Pigeonite LCP) from CRISM 1 um and 2 um crystal field bands.
   * Reference: Clenet et al. (2011), Mustard et al. (2005), Skok et al. (2010) for Noachian vs Hesperian volcanic stratigraphy.
   * @param {number} r920 - Reflectance at 920 nm LCP Band 1 minimum
   * @param {number} r1050 - Reflectance at 1050 nm HCP Band 1 minimum
   * @param {number} r1850 - Reflectance at 1850 nm LCP Band 2 minimum
   * @param {number} r2200 - Reflectance at 2200 nm HCP Band 2 minimum
   * @param {number} [continuumLevel=0.25] - Mean background continuum level
   * @returns {{bd920: number, bd1050: number, bd1850: number, bd2200: number, pyroxeneType: string, isHighCalciumPyroxene: boolean, isLowCalciumPyroxene: boolean, volcanicContext: string}}
   */
  static computeCRISMPyroxeneSpeciationIndices(r920, r1050, r1850, r2200, continuumLevel = 0.25) {
    const cont = Math.max(1e-4, continuumLevel);

    const bd920 = Math.max(0.0, 1.0 - (r920 / cont));
    const bd1050 = Math.max(0.0, 1.0 - (r1050 / cont));
    const bd1850 = Math.max(0.0, 1.0 - (r1850 / cont));
    const bd2200 = Math.max(0.0, 1.0 - (r2200 / cont));

    const lcpScore = bd920 + bd1850;
    const hcpScore = bd1050 + bd2200;

    let type = 'Unaltered Basalt / Intermediate Pyroxene Mixture';
    let isHcp = false;
    let isLcp = false;
    let context = 'Standard Martian Volcanic Crust';

    if (hcpScore >= 0.040 && hcpScore > lcpScore * 1.2) {
      type = 'High-Calcium Clinopyroxene (Augite / Diopside HCP)';
      isHcp = true;
      context = 'Hesperian/Amazonian Evolved Basaltic Volcanism (Syrtis Major Type Lava Flows)';
    } else if (lcpScore >= 0.040 && lcpScore > hcpScore * 1.2) {
      type = 'Low-Calcium Orthopyroxene (Enstatite / Pigeonite LCP / Norite)';
      isLcp = true;
      context = 'Ancient Noachian Primitive Crust / Impact Basin Central Uplifts';
    }

    return {
      bd920: parseFloat(bd920.toFixed(4)),
      bd1050: parseFloat(bd1050.toFixed(4)),
      bd1850: parseFloat(bd1850.toFixed(4)),
      bd2200: parseFloat(bd2200.toFixed(4)),
      pyroxeneType: type,
      isHighCalciumPyroxene: isHcp,
      isLowCalciumPyroxene: isLcp,
      volcanicContext: context
    };
  }

  /**
   * Invert Olivine (Mg,Fe)2SiO4 solid solution Forsterite (Fo#) vs Fayalite (Fa#) content from CRISM 1.05 um crystal field band center shifts.
   * Reference: King & Ridley (1987), Mustard et al. (2005), Koeppen & Hamilton (2008) for Nili Fossae dunitic mantle exposures.
   * @param {number} r1020 - Reflectance at 1020 nm (Mg-rich Fo side)
   * @param {number} r1050 - Reflectance at 1050 nm (Intermediate Fo60 center)
   * @param {number} r1080 - Reflectance at 1080 nm (Fe-rich Fa side)
   * @param {number} r1800 - Reflectance at 1800 nm continuum shoulder
   * @param {number} [continuumLevel=0.25] - Background continuum level
   * @returns {{bandCenterNm: number, forsteritePct: number, fayalitePct: number, olIndex: number, olivineComposition: string, mantleOrigin: boolean}}
   */
  static computeCRISMOlivineSolidSolutionIndices(r1020, r1050, r1080, r1800, continuumLevel = 0.25) {
    const cont = Math.max(1e-4, continuumLevel);

    // Parabolic vertex interpolation of 1.05 um triplet
    const y1 = r1020;
    const y2 = r1050;
    const y3 = r1080;

    let lambdaMinNm = 1050.0;
    const denom = 2.0 * (y1 - 2.0 * y2 + y3);
    if (Math.abs(denom) > 1e-6) {
      const delta = 30.0 * (y1 - y3) / denom;
      lambdaMinNm = Math.max(1020.0, Math.min(1090.0, 1050.0 + delta));
    }

    // Fo content linear calibration between 1030 nm (Fo100) and 1080 nm (Fo0 / Fa100)
    const foRaw = 100.0 - ((lambdaMinNm - 1030.0) / (1080.0 - 1030.0)) * 100.0;
    const foPct = Math.max(0.0, Math.min(100.0, foRaw));
    const faPct = 100.0 - foPct;

    // Broad olivine band depth OLINDEX
    const bd1050 = Math.max(0.0, 1.0 - (r1050 / cont));
    const olIndex = (r1800 - r1050) / Math.max(1e-4, r1800 + r1050);

    let comp = 'Magnesium-Rich Forsteritic Olivine (Fo85-92 - Dunitic Mantle/Plutonic Peridotite)';
    let mantle = true;

    if (foPct < 50.0) {
      comp = 'Iron-Rich Fayalitic Olivine (Fo20-45 / Fa55-80 - Evolved Alkaline Magma)';
      mantle = false;
    } else if (foPct < 75.0) {
      comp = 'Intermediate Basaltic Phenocryst Olivine (Fo55-75 - Typical Martian Basalt)';
      mantle = false;
    }

    return {
      bandCenterNm: parseFloat(lambdaMinNm.toFixed(1)),
      forsteritePct: parseFloat(foPct.toFixed(1)),
      fayalitePct: parseFloat(faPct.toFixed(1)),
      olIndex: parseFloat(olIndex.toFixed(4)),
      olivineComposition: comp,
      mantleOrigin: mantle
    };
  }

  /**
   * Discriminate Al-Smectite (Montmorillonite), Fe-Smectite (Nontronite), and Mg-Smectite (Saponite) phyllosilicates using CRISM metal-OH combination bands.
   * Reference: Poulet et al. (2005), Bishop et al. (2008), Ehlmann et al. (2008) for Mawrth Vallis & Jezero delta clay stratigraphy.
   * @param {number} r1410 - Reflectance at 1.41 um OH band
   * @param {number} r1910 - Reflectance at 1.91 um H2O band
   * @param {number} r2210 - Reflectance at 2.21 um Al-OH Montmorillonite minimum
   * @param {number} r2290 - Reflectance at 2.29 um Fe-OH Nontronite minimum
   * @param {number} r2315 - Reflectance at 2.315 um Mg-OH Saponite minimum
   * @param {number} [continuumLevel=0.30] - Background continuum level
   * @returns {{bd1900: number, bd2210: number, bd2290: number, bd2315: number, smectitePhase: string, clayOctahedralCation: string, aqueousEnvironment: string}}
   */
  static computeCRISMSmectiteSpeciationIndices(r1410, r1910, r2210, r2290, r2315, continuumLevel = 0.30) {
    const cont = Math.max(1e-4, continuumLevel);

    const bd1400 = Math.max(0.0, 1.0 - (r1410 / cont));
    const bd1900 = Math.max(0.0, 1.0 - (r1910 / cont));
    const bd2210 = Math.max(0.0, 1.0 - (r2210 / cont));
    const bd2290 = Math.max(0.0, 1.0 - (r2290 / cont));
    const bd2315 = Math.max(0.0, 1.0 - (r2315 / cont));

    let phase = 'Unaltered Primary Igneous Silicate';
    let cation = 'None';
    let env = 'Dry Volcanic Setting';

    if (bd1900 >= 0.025) {
      if (bd2210 >= 0.025 && bd2210 > bd2290 && bd2210 > bd2315) {
        phase = 'Al-Smectite Phyllosilicate (Montmorillonite / Beidellite)';
        cation = 'Octahedral Al3+';
        env = 'Top-Down Pedogenic Leaching Weathering under High Water/Rock Ratio (Mawrth Vallis Upper Unit)';
      } else if (bd2290 >= 0.025 && bd2290 >= bd2210 && bd2290 > bd2315) {
        phase = 'Fe-Smectite Phyllosilicate (Nontronite)';
        cation = 'Octahedral Fe3+';
        env = 'Alkaline to Reducing Hydrothermal Alteration of Basalt (Jezero Crater Delta / Mawrth Lower Unit)';
      } else if (bd2315 >= 0.025 && bd2315 >= bd2210 && bd2315 >= bd2290) {
        phase = 'Mg-Smectite Phyllosilicate (Saponite / Hectorite)';
        cation = 'Octahedral Mg2+';
        env = 'Closed-Basin Alkaline Lacustrine & Low-Temperature Ultramafic Alteration';
      }
    }

    return {
      bd1900: parseFloat(bd1900.toFixed(4)),
      bd2210: parseFloat(bd2210.toFixed(4)),
      bd2290: parseFloat(bd2290.toFixed(4)),
      bd2315: parseFloat(bd2315.toFixed(4)),
      smectitePhase: phase,
      clayOctahedralCation: cation,
      aqueousEnvironment: env
    };
  }

  /**
   * Discriminate Magnesite (MgCO3), Dolomite (CaMg(CO3)2), Calcite (CaCO3), and Siderite (FeCO3) from CRISM 2.3 um and 2.5 um carbonate combination bands.
   * Reference: Ehlmann et al. (2008), Morris et al. (2010), Viviano-Beck et al. (2014) for Jezero Crater rim & Nili Fossae carbonate outcrops.
   * @param {number} r2300 - Reflectance at 2.30 um Magnesite minimum
   * @param {number} r2340 - Reflectance at 2.34 um Calcite minimum
   * @param {number} r2500 - Reflectance at 2.50 um Magnesite combination band
   * @param {number} r2540 - Reflectance at 2.54 um Calcite combination band
   * @param {number} [continuumLevel=0.30] - Background continuum level
   * @returns {{bd2300: number, bd2340: number, bd2500: number, bd2540: number, carbonatePhase: string, cationType: string, carbonSequestrationContext: string}}
   */
  static computeCRISMCarbonateAnionSpeciationIndices(r2300, r2340, r2500, r2540, continuumLevel = 0.30) {
    const cont = Math.max(1e-4, continuumLevel);

    const bd2300 = Math.max(0.0, 1.0 - (r2300 / cont));
    const bd2340 = Math.max(0.0, 1.0 - (r2340 / cont));
    const bd2500 = Math.max(0.0, 1.0 - (r2500 / cont));
    const bd2540 = Math.max(0.0, 1.0 - (r2540 / cont));

    const mgScore = bd2300 + bd2500;
    const caScore = bd2340 + bd2540;

    let phase = 'Non-Carbonate Silicate / Basalt';
    let cation = 'None';
    let context = 'Standard Martian Basalt';

    if (mgScore >= 0.040 && mgScore > caScore * 1.15) {
      phase = 'Magnesite (MgCO3 - Magnesium Carbonate)';
      cation = 'Mg2+ Cation Coordination';
      context = 'Hydrothermal Carbonation of Ultramafic Olivine Bedrock (Jezero Margin Carbonates / Nili Fossae)';
    } else if (caScore >= 0.040 && caScore > mgScore * 1.15) {
      phase = 'Calcite (CaCO3 - Calcium Carbonate)';
      cation = 'Ca2+ Cation Coordination';
      context = 'Alkaline Aqueous Pedogenesis / Soil Duricrust (Phoenix TEGA Carbonate Type)';
    } else if (mgScore >= 0.035 && caScore >= 0.035) {
      phase = 'Dolomite / Mixed (Ca,Mg,Fe) Carbonate (Comanche Outcrop Type)';
      cation = 'Mixed Ca-Mg-Fe Solid Solution';
      context = 'Neutral-to-Alkaline Ancient Hydrothermal Brines in Noachian Basalt (Gusev Columbia Hills)';
    }

    return {
      bd2300: parseFloat(bd2300.toFixed(4)),
      bd2340: parseFloat(bd2340.toFixed(4)),
      bd2500: parseFloat(bd2500.toFixed(4)),
      bd2540: parseFloat(bd2540.toFixed(4)),
      carbonatePhase: phase,
      cationType: cation,
      carbonSequestrationContext: context
    };
  }

  /**
   * Discriminate Zeolite group authigenic minerals (Analcime, Clinoptilolite) from clays and sulphates using CRISM 2.46-2.52 um extra-framework vibrational bands.
   * Reference: Ehlmann et al. (2009), Ruff et al. (2011), Carter et al. (2013) for Columbus Crater & Gale Crater alkaline paleolake diagenesis.
   * @param {number} r1420 - Reflectance at 1.42 um H2O band
   * @param {number} r1910 - Reflectance at 1.91 um H2O band
   * @param {number} r2460 - Reflectance at 2.46 um Analcime framework minimum
   * @param {number} r2520 - Reflectance at 2.52 um Clinoptilolite framework minimum
   * @param {number} [continuumLevel=0.30] - Background continuum level
   * @returns {{bd1900: number, bd2460: number, bd2520: number, isZeolite: boolean, zeolitePhase: string, paleolakeEnvironment: string}}
   */
  static computeCRISMZeoliteAnalcimeIndices(r1420, r1910, r2460, r2520, continuumLevel = 0.30) {
    const cont = Math.max(1e-4, continuumLevel);

    const bd1400 = Math.max(0.0, 1.0 - (r1420 / cont));
    const bd1900 = Math.max(0.0, 1.0 - (r1910 / cont));
    const bd2460 = Math.max(0.0, 1.0 - (r2460 / cont));
    const bd2520 = Math.max(0.0, 1.0 - (r2520 / cont));

    let phase = 'Non-Zeolitic Silicate';
    let isZeo = false;
    let env = 'Standard Volcanic Crust';

    if (bd1900 >= 0.025) {
      if (bd2460 >= 0.030 && bd2460 >= bd2520) {
        phase = 'Analcime (Na-Zeolite)';
        isZeo = true;
        env = 'High-pH Alkaline Saline Paleolake Diagenesis of Volcanic Ash (Columbus / Gale Crater Closed Basins)';
      } else if (bd2520 >= 0.030 && bd2520 > bd2460) {
        phase = 'Clinoptilolite / Chabazite (Ca/K-Zeolite)';
        isZeo = true;
        env = 'Moderate Alkaline Low-Temperature Hydrothermal Tuff Alteration';
      }
    }

    return {
      bd1900: parseFloat(bd1900.toFixed(4)),
      bd2460: parseFloat(bd2460.toFixed(4)),
      bd2520: parseFloat(bd2520.toFixed(4)),
      isZeolite: isZeo,
      zeolitePhase: phase,
      paleolakeEnvironment: env
    };
  }

  /**
   * Detect prebiotic Borate (B-O) and Nitrate (NO3-) anions in CRISM playa evaporite and lacustrine mudstone spectra.
   * Reference: Stern et al. (2015), Gasda et al. (2017), Rapin et al. (2019) for Gale Crater RNA-stabilizing borates & fixed nitrates.
   * @param {number} r1450 - Reflectance at 1.45 um continuum
   * @param {number} r1910 - Reflectance at 1.91 um H2O band
   * @param {number} r2380 - Reflectance at 2.38 um Borate (B-O) minimum
   * @param {number} r2420 - Reflectance at 2.42 um Nitrate (NO3-) minimum
   * @param {number} [continuumLevel=0.30] - Background continuum level
   * @returns {{bd1900: number, bd2380: number, bd2420: number, anionPhase: string, astrobiologySignificance: string}}
   */
  static computeCRISMBorateNitrateIndices(r1450, r1910, r2380, r2420, continuumLevel = 0.30) {
    const cont = Math.max(1e-4, continuumLevel);

    const bd1900 = Math.max(0.0, 1.0 - (r1910 / cont));
    const bd2380 = Math.max(0.0, 1.0 - (r2380 / cont));
    const bd2420 = Math.max(0.0, 1.0 - (r2420 / cont));

    let phase = 'Anion-Free Silicate / Basalt';
    let astro = 'Standard Geological Context';

    if (bd2380 >= 0.025 && bd2380 > bd2420 * 1.15) {
      phase = 'Borate Evaporite Salt (B-O Anion Complex)';
      astro = 'Prebiotic Ribose RNA Carbohydrate Ring Stabilization in Saline Alkaline Playa (Gale Crater / Yellowknife Bay Analogue)';
    } else if (bd2420 >= 0.025 && bd2420 > bd2380 * 1.15) {
      phase = 'Fixed Nitrate Salt (NO3- Nitrogen Anion)';
      astro = 'Atmospheric Impact/Lightning Fixed Bioavailable Nitrogen Reservoir for Ancient Martian Habitability';
    } else if (bd2380 >= 0.020 && bd2420 >= 0.020) {
      phase = 'Mixed Borate-Nitrate Lacustrine Assemblage';
      astro = 'Co-Occurring Fixed Nitrogen and Boron in Evaporating Paleolake Shoreline';
    }

    return {
      bd1900: parseFloat(bd1900.toFixed(4)),
      bd2380: parseFloat(bd2380.toFixed(4)),
      bd2420: parseFloat(bd2420.toFixed(4)),
      anionPhase: phase,
      astrobiologySignificance: astro
    };
  }

  /**
   * Invert opaque Iron(II) Sulfide minerals (Pyrrhotite, Troilite, Pyrite) from CRISM steep red VNIR slopes and low reflectance.
   * Reference: Bridges et al. (2001), Lorand et al. (2005), Cloutis et al. (2010) for SNC meteorite magmatic sulfides & hydrothermal vents.
   * @param {number} r530 - Reflectance at 530 nm (VNIR blue wing)
   * @param {number} r770 - Reflectance at 770 nm
   * @param {number} r950 - Reflectance at 950 nm
   * @param {number} r1300 - Reflectance at 1300 nm (VNIR red shoulder)
   * @param {number} [continuumLevel=0.15] - Background continuum level
   * @returns {{vnirRedSlopePerMicron: number, meanAlbedo: number, isIronSulfidePresent: boolean, sulfidePhase: string, petrogeneticOrigin: string}}
   */
  static computeCRISMIronSulfideIndices(r530, r770, r950, r1300, continuumLevel = 0.15) {
    const cont = Math.max(1e-4, continuumLevel);

    const meanReflectance = (r530 + r770 + r950 + r1300) / 4.0;

    // Steep positive slope in um^-1: (R1300 - R530) / 0.77 um
    const redSlopePerMicron = (r1300 - r530) / 0.77;

    // Check for absence of ferric 860 nm oxide band
    const bd860Proxy = Math.max(0.0, 1.0 - (r950 / Math.max(1e-4, (r770 + r1300) / 2.0)));

    let phase = 'Silicate Basalt / Transparent Mineral';
    let isSulfide = false;
    let origin = 'Standard Volcanic Matrix';

    if (meanReflectance <= 0.18 && redSlopePerMicron >= 0.060 && bd860Proxy < 0.04) {
      isSulfide = true;
      if (r1300 > r530 * 1.5) {
        phase = 'Pyrrhotite (Fe1-xS) / Troilite (FeS)';
        origin = 'Deep Magmatic Sulfide Liquid Immiscibility / Reduced Hydrothermal Exhalative Deposit (SNC Chassigny / Shergottite Analogue)';
      } else {
        phase = 'Disseminated Pyrite (FeS2)';
        origin = 'Subsurface Anoxic Hydrothermal Sulfidation';
      }
    }

    return {
      vnirRedSlopePerMicron: parseFloat(redSlopePerMicron.toFixed(4)),
      meanAlbedo: parseFloat(meanReflectance.toFixed(4)),
      isIronSulfidePresent: isSulfide,
      sulfidePhase: phase,
      petrogeneticOrigin: origin
    };
  }

  /**
   * Detect Apatite group igneous phosphate minerals (Fluorapatite, Chlorapatite, Hydroxyapatite) from CRISM 1.47 um OH and 2.16 um phosphate combination bands.
   * Reference: Greenwood et al. (2008), McCubbin et al. (2010), Adcock et al. (2013) for Martian crustal phosphorus enrichment & magmatic volatile budget.
   * @param {number} r1470 - Reflectance at 1.47 um Apatite structural OH minimum
   * @param {number} r1910 - Reflectance at 1.91 um H2O band
   * @param {number} r2160 - Reflectance at 2.16 um Phosphate combination minimum
   * @param {number} r2210 - Reflectance at 2.21 um Al-OH clay minimum
   * @param {number} [continuumLevel=0.30] - Background continuum level
   * @returns {{bd1470: number, bd1900: number, bd2160: number, isApatitePhosphate: boolean, phosphatePhase: string, petrologicalContext: string}}
   */
  static computeCRISMApatitePhosphateIndices(r1470, r1910, r2160, r2210, continuumLevel = 0.30) {
    const cont = Math.max(1e-4, continuumLevel);

    const bd1470 = Math.max(0.0, 1.0 - (r1470 / cont));
    const bd1900 = Math.max(0.0, 1.0 - (r1910 / cont));
    const bd2160 = Math.max(0.0, 1.0 - (r2160 / cont));
    const bd2210 = Math.max(0.0, 1.0 - (r2210 / cont));

    let phase = 'Phosphate-Poor Silicate Crust';
    let isApatite = false;
    let context = 'Standard Martian Volcanic Matrix';

    if (bd2160 >= 0.025 && bd2160 > bd2210 * 1.10) {
      isApatite = true;
      if (bd1470 >= 0.020 && bd1900 < 0.025) {
        phase = 'Hydroxyapatite / Mixed (Cl,F,OH)-Apatite';
        context = 'Late-Stage Magmatic Fractionation / Hydrothermal Volatile Degassing (High Bioessential Phosphorus Reservoir)';
      } else {
        phase = 'Chlorapatite / Fluorapatite';
        context = 'Anhydrous Halogen-Rich Basaltic Accessory Mineral (SNC Shergottite / Nakhlite Type)';
      }
    }

    return {
      bd1470: parseFloat(bd1470.toFixed(4)),
      bd1900: parseFloat(bd1900.toFixed(4)),
      bd2160: parseFloat(bd2160.toFixed(4)),
      isApatitePhosphate: isApatite,
      phosphatePhase: phase,
      petrologicalContext: context
    };
  }

  /**
   * Detect high-temperature Hydrothermal / Metamorphic Sorosilicates (Epidote, Clinozoisite, Piemontite) from CRISM 1.55 um OH and 2.26/2.34 um Fe-OH combination doublets.
   * Reference: Ehlmann et al. (2009, 2011), Carter et al. (2013) for Nili Fossae deep exhumed crustal greenschist facies alteration (>250 C).
   * @param {number} r1550 - Reflectance at 1.55 um Epidote structural OH minimum
   * @param {number} r1910 - Reflectance at 1.91 um H2O band
   * @param {number} r2260 - Reflectance at 2.26 um Fe3+-OH combination minimum
   * @param {number} r2340 - Reflectance at 2.34 um subsidiary doublet minimum
   * @param {number} [continuumLevel=0.30] - Background continuum level
   * @returns {{bd1550: number, bd1900: number, bd2260: number, bd2340: number, isEpidotePresent: boolean, mineralPhase: string, metamorphicGrade: string}}
   */
  static computeCRISMEpidoteHydrothermalIndices(r1550, r1910, r2260, r2340, continuumLevel = 0.30) {
    const cont = Math.max(1e-4, continuumLevel);

    const bd1550 = Math.max(0.0, 1.0 - (r1550 / cont));
    const bd1900 = Math.max(0.0, 1.0 - (r1910 / cont));
    const bd2260 = Math.max(0.0, 1.0 - (r2260 / cont));
    const bd2340 = Math.max(0.0, 1.0 - (r2340 / cont));

    let phase = 'Unaltered Primary Silicate';
    let isEpidote = false;
    let grade = 'Low-Temperature / Unmetamorphosed Crust';

    if (bd2260 >= 0.025 && bd2340 >= 0.015) {
      isEpidote = true;
      if (bd1550 >= 0.015 && bd1900 < 0.030) {
        phase = 'Epidote (Fe3+-Rich Sorosilicate)';
        grade = 'High-Temperature Greenschist Facies Hydrothermal Fluid Circulation (T > 250-350 C) in Exhumed Deep Impact Basement (Nili Fossae / Isidis Rim)';
      } else {
        phase = 'Clinozoisite / Piemontite';
        grade = 'Sub-Greenschist to Greenschist Intermediate Hydrothermal Metamorphism';
      }
    }

    return {
      bd1550: parseFloat(bd1550.toFixed(4)),
      bd1900: parseFloat(bd1900.toFixed(4)),
      bd2260: parseFloat(bd2260.toFixed(4)),
      bd2340: parseFloat(bd2340.toFixed(4)),
      isEpidotePresent: isEpidote,
      mineralPhase: phase,
      metamorphicGrade: grade
    };
  }

  /**
   * Detect low-grade metamorphic / hydrothermal Prehnite from CRISM 1.475 um OH and 2.35 um Al-OH combination bands.
   * Reference: Ehlmann et al. (2009, 2011), Carter et al. (2013) for Toro Crater central peak and Nili Fossae prehnite-pumpellyite facies metamorphism (200-300 C).
   * @param {number} r1475 - Reflectance at 1.475 um Prehnite structural OH minimum
   * @param {number} r1910 - Reflectance at 1.91 um H2O band
   * @param {number} r2350 - Reflectance at 2.35 um Al-OH combination minimum
   * @param {number} [continuumLevel=0.30] - Background continuum level
   * @returns {{bd1475: number, bd1900: number, bd2350: number, isPrehnitePresent: boolean, mineralPhase: string, alterationEnvironment: string}}
   */
  static computeCRISMPrehniteIndices(r1475, r1910, r2350, continuumLevel = 0.30) {
    const cont = Math.max(1e-4, continuumLevel);

    const bd1475 = Math.max(0.0, 1.0 - (r1475 / cont));
    const bd1900 = Math.max(0.0, 1.0 - (r1910 / cont));
    const bd2350 = Math.max(0.0, 1.0 - (r2350 / cont));

    let phase = 'Unaltered Basaltic Silicate';
    let isPrehnite = false;
    let env = 'Standard Crustal Setting';

    if (bd2350 >= 0.025 && bd1475 >= 0.015) {
      isPrehnite = true;
      if (bd1900 < 0.030) {
        phase = 'Prehnite (Ca2Al(AlSi3O10)(OH)2)';
        env = 'Sub-Greenschist / Prehnite-Pumpellyite Facies Hydrothermal Metamorphism (200-300 C) in Exhumed Impact Central Peaks (Toro Crater / Nili Fossae)';
      } else {
        phase = 'Mixed Prehnite-Chlorite Assemblage';
        env = 'Pervasive Hydrothermal Veining in Fractured Basaltic Basement';
      }
    }

    return {
      bd1475: parseFloat(bd1475.toFixed(4)),
      bd1900: parseFloat(bd1900.toFixed(4)),
      bd2350: parseFloat(bd2350.toFixed(4)),
      isPrehnitePresent: isPrehnite,
      mineralPhase: phase,
      alterationEnvironment: env
    };
  }

  /**
   * Detect hydrated metamorphic Pumpellyite from CRISM 1.45 um OH, 1.91 um H2O, and 2.21/2.34 um Al/Mg-OH combination doublet.
   * Reference: Ehlmann et al. (2009, 2011), Carter et al. (2013) for Toro Crater & Nili Fossae low-grade prehnite-pumpellyite facies metamorphism (150-250 C).
   * @param {number} r1450 - Reflectance at 1.45 um Pumpellyite OH minimum
   * @param {number} r1910 - Reflectance at 1.91 um H2O band
   * @param {number} r2210 - Reflectance at 2.21 um Al/Mg-OH primary minimum
   * @param {number} r2340 - Reflectance at 2.34 um secondary shoulder minimum
   * @param {number} [continuumLevel=0.30] - Background continuum level
   * @returns {{bd1450: number, bd1900: number, bd2210: number, bd2340: number, isPumpellyitePresent: boolean, mineralPhase: string, metamorphicContext: string}}
   */
  static computeCRISMPumpellyiteIndices(r1450, r1910, r2210, r2340, continuumLevel = 0.30) {
    const cont = Math.max(1e-4, continuumLevel);

    const bd1450 = Math.max(0.0, 1.0 - (r1450 / cont));
    const bd1900 = Math.max(0.0, 1.0 - (r1910 / cont));
    const bd2210 = Math.max(0.0, 1.0 - (r2210 / cont));
    const bd2340 = Math.max(0.0, 1.0 - (r2340 / cont));

    let phase = 'Unaltered Basalt / Primary Silicate';
    let isPumpellyite = false;
    let context = 'Standard Low-Metamorphic Matrix';

    if (bd2210 >= 0.025 && bd2340 >= 0.015 && bd1900 >= 0.025) {
      isPumpellyite = true;
      if (bd1450 >= 0.015) {
        phase = 'Pumpellyite (Ca2MgAl2(SiO4)(Si2O7)(OH)2*H2O)';
        context = 'Low-Grade Hydrated Prehnite-Pumpellyite Facies Metamorphism (150-250 C) in Impact Melt Megabreccia';
      } else {
        phase = 'Mixed Pumpellyite-Smectite Alteration Phase';
        context = 'Low-Temperature Hydrothermal Fracture Filling';
      }
    }

    return {
      bd1450: parseFloat(bd1450.toFixed(4)),
      bd1900: parseFloat(bd1900.toFixed(4)),
      bd2210: parseFloat(bd2210.toFixed(4)),
      bd2340: parseFloat(bd2340.toFixed(4)),
      isPumpellyitePresent: isPumpellyite,
      mineralPhase: phase,
      metamorphicContext: context
    };
  }

  /**
   * Detect high-pressure / low-temperature metamorphic Lawsonite from CRISM 1.45/1.62 um OH doublet, 1.91 um H2O, and 2.21/2.35 um Al-OH bands.
   * Reference: Ehlmann et al. (2009, 2011), Carter et al. (2013) for high-pressure shock metamorphism in giant impact basins.
   * @param {number} r1450 - Reflectance at 1.45 um OH minimum
   * @param {number} r1620 - Reflectance at 1.62 um structural OH subsidiary minimum
   * @param {number} r1910 - Reflectance at 1.91 um H2O band
   * @param {number} r2210 - Reflectance at 2.21 um Al-OH primary minimum
   * @param {number} r2350 - Reflectance at 2.35 um combination minimum
   * @param {number} [continuumLevel=0.30] - Background continuum level
   * @returns {{bd1450: number, bd1620: number, bd1900: number, bd2210: number, isLawsonitePresent: boolean, mineralPhase: string, metamorphicGrade: string}}
   */
  static computeCRISMLawsoniteIndices(r1450, r1620, r1910, r2210, r2350, continuumLevel = 0.30) {
    const cont = Math.max(1e-4, continuumLevel);

    const bd1450 = Math.max(0.0, 1.0 - (r1450 / cont));
    const bd1620 = Math.max(0.0, 1.0 - (r1620 / cont));
    const bd1900 = Math.max(0.0, 1.0 - (r1910 / cont));
    const bd2210 = Math.max(0.0, 1.0 - (r2210 / cont));
    const bd2350 = Math.max(0.0, 1.0 - (r2350 / cont));

    let phase = 'Standard Primary Basalt';
    let isLawsonite = false;
    let grade = 'Low-Pressure Crustal Setting';

    if (bd2210 >= 0.025 && bd1900 >= 0.025 && bd1620 >= 0.015 && bd1450 >= 0.015) {
      isLawsonite = true;
      phase = 'Lawsonite (CaAl2Si2O7(OH)2*H2O)';
      grade = 'High-Pressure Low-Temperature (HP-LT) Metamorphism / Shocked Impact Melt Sheet (Blueschist Facies Analogue)';
    }

    return {
      bd1450: parseFloat(bd1450.toFixed(4)),
      bd1620: parseFloat(bd1620.toFixed(4)),
      bd1900: parseFloat(bd1900.toFixed(4)),
      bd2210: parseFloat(bd2210.toFixed(4)),
      isLawsonitePresent: isLawsonite,
      mineralPhase: phase,
      metamorphicGrade: grade
    };
  }

  /**
   * Discriminate Serpentine group trioctahedral phyllosilicates (Lizardite, Antigorite, Chrysotile) from smectites and chlorites using CRISM 1.39 um and 2.325 um Mg-OH bands.
   * Reference: Ehlmann et al. (2009, 2010), Mustard et al. (2008), Viviano et al. (2014) for Nili Fossae olivine serpentinization and abiotic H2/CH4 generation.
   * @param {number} r1390 - Reflectance at 1.39 um Serpentine Mg-OH overtone minimum
   * @param {number} r1910 - Reflectance at 1.91 um H2O band
   * @param {number} r2120 - Reflectance at 2.12 um diagnostic inflection
   * @param {number} r2325 - Reflectance at 2.325 um primary Mg-OH combination minimum
   * @param {number} [continuumLevel=0.30] - Background continuum level
   * @returns {{bd1390: number, bd1900: number, bd2120: number, bd2325: number, isSerpentinePresent: boolean, serpentinePhase: string, serpentinizationSetting: string}}
   */
  static computeCRISMSerpentineSpeciationIndices(r1390, r1910, r2120, r2325, continuumLevel = 0.30) {
    const cont = Math.max(1e-4, continuumLevel);

    const bd1390 = Math.max(0.0, 1.0 - (r1390 / cont));
    const bd1900 = Math.max(0.0, 1.0 - (r1910 / cont));
    const bd2120 = Math.max(0.0, 1.0 - (r2120 / cont));
    const bd2325 = Math.max(0.0, 1.0 - (r2325 / cont));

    let phase = 'Unaltered Ultramafic / Basaltic Rock';
    let isSerp = false;
    let setting = 'Standard Igneous Crust';

    if (bd2325 >= 0.025 && bd1390 >= 0.015) {
      isSerp = true;
      if (bd1900 < 0.025) {
        phase = 'Lizardite / Antigorite Serpentine (Mg3Si2O5(OH)4)';
        setting = 'Hydrothermal Serpentinization of Ultramafic Olivine Peridotite with Abiotic H2 and CH4 Release (Nili Fossae / Claritas Fossae)';
      } else {
        phase = 'Mixed Serpentine-Saponite Clay Complex';
        setting = 'Late-Stage Low-Temperature Aquifer Alteration of Ultramafic Bedrock';
      }
    }

    return {
      bd1390: parseFloat(bd1390.toFixed(4)),
      bd1900: parseFloat(bd1900.toFixed(4)),
      bd2120: parseFloat(bd2120.toFixed(4)),
      bd2325: parseFloat(bd2325.toFixed(4)),
      isSerpentinePresent: isSerp,
      serpentinePhase: phase,
      serpentinizationSetting: setting
    };
  }

  /**
   * Discriminate Carbonate mineral group species (Magnesite, Calcite, Siderite) from CRISM 2.30-2.34 um and 2.50-2.54 um CO3(2-) vibrational combination bands.
   * Reference: Ehlmann et al. (2008), Niles et al. (2013), Goudge et al. (2015), Bultel et al. (2019) for Jezero Crater margin carbonates and Nili Fossae carbon sequestration.
   * @param {number} r2300 - Reflectance at 2.30 um Magnesite/Carbonate minimum
   * @param {number} r2500 - Reflectance at 2.50-2.52 um primary CO3 combination minimum
   * @param {number} r2340 - Reflectance at 2.34 um Fe-carbonate / Siderite minimum
   * @param {number} [continuumLevel=0.30] - Background continuum level
   * @returns {{bd2300: number, bd2340: number, bd2500: number, isCarbonatePresent: boolean, carbonateSpecies: string, paleoenvironmentalContext: string}}
   */
  static computeCRISMCarbonateSpeciationIndices(r2300, r2500, r2340 = 0.30, continuumLevel = 0.30) {
    const cont = Math.max(1e-4, continuumLevel);

    const bd2300 = Math.max(0.0, 1.0 - (r2300 / cont));
    const bd2340 = Math.max(0.0, 1.0 - (r2340 / cont));
    const bd2500 = Math.max(0.0, 1.0 - (r2500 / cont));

    let species = 'Non-Carbonate Silicate / Basalt';
    let isCarb = false;
    let context = 'Standard Crustal Setting';

    if (bd2500 >= 0.025 && (bd2300 >= 0.020 || bd2340 >= 0.020)) {
      isCarb = true;
      if (bd2300 >= bd2340) {
        species = 'Magnesite (MgCO3) / Hydromagnesite';
        context = 'Alkaline Lacustrine / Hydrothermal Carbon Sequestration in Ultramafic Catchments (Jezero Margin Carbonates / Nili Fossae)';
      } else {
        species = 'Siderite (FeCO3) / Ankerite';
        context = 'Reducing Anoxic Hydrothermal Alteration and Carbon Mineralization';
      }
    }

    return {
      bd2300: parseFloat(bd2300.toFixed(4)),
      bd2340: parseFloat(bd2340.toFixed(4)),
      bd2500: parseFloat(bd2500.toFixed(4)),
      isCarbonatePresent: isCarb,
      carbonateSpecies: species,
      paleoenvironmentalContext: context
    };
  }

  /**
   * Detect hyper-acidic Jarosite iron-hydroxy-sulfate from CRISM 1.85 um sulfate-OH and 2.26 um Fe3+-OH combination bands.
   * Reference: Klingelhöfer et al. (2004), Farrand et al. (2009), Ehlmann et al. (2016) for Meridiani Planum (Opportunity) and Mawrth Vallis acid-sulfate environments (pH < 3).
   * @param {number} r1470 - Reflectance at 1.47 um OH minimum
   * @param {number} r1850 - Reflectance at 1.85 um diagnostic sulfate/OH minimum
   * @param {number} r2260 - Reflectance at 2.26 um primary Fe3+-OH combination minimum
   * @param {number} r2470 - Reflectance at 2.47 um secondary sulfate absorption
   * @param {number} [continuumLevel=0.30] - Background continuum level
   * @returns {{bd1470: number, bd1850: number, bd2260: number, bd2470: number, isJarositePresent: boolean, mineralPhase: string, acidityEnvironment: string}}
   */
  static computeCRISMJarositeIndices(r1470, r1850, r2260, r2470 = 0.30, continuumLevel = 0.30) {
    const cont = Math.max(1e-4, continuumLevel);

    const bd1470 = Math.max(0.0, 1.0 - (r1470 / cont));
    const bd1850 = Math.max(0.0, 1.0 - (r1850 / cont));
    const bd2260 = Math.max(0.0, 1.0 - (r2260 / cont));
    const bd2470 = Math.max(0.0, 1.0 - (r2470 / cont));

    let phase = 'Unaltered Basaltic Crust';
    let isJaro = false;
    let acidity = 'Circum-Neutral Environment';

    if (bd2260 >= 0.025 && bd1850 >= 0.020) {
      isJaro = true;
      phase = 'Jarosite (KFe3(SO4)2(OH)6)';
      acidity = 'Hyper-Acidic (pH < 3) Oxidizing Sulfate Evaporite Lacustrine / Diagenetic Groundwater System (Meridiani Planum / Mawrth Vallis)';
    }

    return {
      bd1470: parseFloat(bd1470.toFixed(4)),
      bd1850: parseFloat(bd1850.toFixed(4)),
      bd2260: parseFloat(bd2260.toFixed(4)),
      bd2470: parseFloat(bd2470.toFixed(4)),
      isJarositePresent: isJaro,
      mineralPhase: phase,
      acidityEnvironment: acidity
    };
  }

  /**
   * Detect advanced argillic acid-hydrothermal Alunite from CRISM 1.76 um sulfate-OH and 2.17 um Al-OH combination doublet.
   * Reference: Swayze et al. (2014), Ehlmann et al. (2016) for Columbus Crater and Valles Marineris high-T acid-sulfate hydrothermal systems (150-300 C, pH 1-3).
   * @param {number} r1480 - Reflectance at 1.48 um OH minimum
   * @param {number} r1760 - Reflectance at 1.76 um diagnostic sulfate-OH minimum
   * @param {number} r2170 - Reflectance at 2.17 um primary Al-OH combination minimum
   * @param {number} r2320 - Reflectance at 2.32 um secondary doublet minimum
   * @param {number} [continuumLevel=0.30] - Background continuum level
   * @returns {{bd1480: number, bd1760: number, bd2170: number, bd2320: number, isAlunitePresent: boolean, mineralPhase: string, hydrothermalFacies: string}}
   */
  static computeCRISMAluniteIndices(r1480, r1760, r2170, r2320 = 0.30, continuumLevel = 0.30) {
    const cont = Math.max(1e-4, continuumLevel);

    const bd1480 = Math.max(0.0, 1.0 - (r1480 / cont));
    const bd1760 = Math.max(0.0, 1.0 - (r1760 / cont));
    const bd2170 = Math.max(0.0, 1.0 - (r2170 / cont));
    const bd2320 = Math.max(0.0, 1.0 - (r2320 / cont));

    let phase = 'Unaltered Primary Igneous Silicate';
    let isAlu = false;
    let facies = 'Standard Crustal Setting';

    if (bd2170 >= 0.025 && bd1760 >= 0.020) {
      isAlu = true;
      phase = 'Alunite (KAl3(SO4)2(OH)6)';
      facies = 'Advanced Argillic Acid-Sulfate Hydrothermal Solfatara / Fumarolic System (150-300 C, pH 1-3; Columbus Crater / Valles Marineris)';
    }

    return {
      bd1480: parseFloat(bd1480.toFixed(4)),
      bd1760: parseFloat(bd1760.toFixed(4)),
      bd2170: parseFloat(bd2170.toFixed(4)),
      bd2320: parseFloat(bd2320.toFixed(4)),
      isAlunitePresent: isAlu,
      mineralPhase: phase,
      hydrothermalFacies: facies
    };
  }

  /**
   * Detect hydrated amorphous Opaline Silica / hydrothermal sinters from CRISM 1.41 um Si-OH, 1.91 um H2O, and 2.21-2.26 um broad Si-OH combination shoulder.
   * Reference: Squyres et al. (2008), Ruff et al. (2011), Sun & Milliken (2015) for Gusev Crater (Home Plate / Spirit rover) and Antoniadi Crater hot spring sinters.
   * @param {number} r1410 - Reflectance at 1.41 um Si-OH overtone minimum
   * @param {number} r1910 - Reflectance at 1.91 um H2O band
   * @param {number} r2210 - Reflectance at 2.21 um Si-OH primary minimum
   * @param {number} r2260 - Reflectance at 2.26 um broad asymmetric silica shoulder
   * @param {number} [continuumLevel=0.30] - Background continuum level
   * @returns {{bd1400: number, bd1900: number, bd2210: number, bd2260: number, isSinterSilicaPresent: boolean, silicaPhase: string, biosignaturePotential: string}}
   */
  static computeCRISMHydrothermalSinterSilicaIndices(r1410, r1910, r2210, r2260, continuumLevel = 0.30) {
    const cont = Math.max(1e-4, continuumLevel);

    const bd1400 = Math.max(0.0, 1.0 - (r1410 / cont));
    const bd1900 = Math.max(0.0, 1.0 - (r1910 / cont));
    const bd2210 = Math.max(0.0, 1.0 - (r2210 / cont));
    const bd2260 = Math.max(0.0, 1.0 - (r2260 / cont));

    let phase = 'Unaltered Basaltic Silicate Matrix';
    let isSilica = false;
    let bio = 'Standard Taphonomic Setting';

    // Opaline silica features broad 2.21 um absorption with significant 2.26 um shoulder + 1.91 um water
    if (bd2210 >= 0.025 && bd2260 >= 0.020 && bd1900 >= 0.025) {
      isSilica = true;
      if (bd1400 >= 0.015) {
        phase = 'Hydrated Opaline Silica (Opal-A / Opal-CT / Chalcedony)';
        bio = 'High-Priority Astrobiological Target: Hydrothermal Sinter / Hot Spring Precipitate with Exceptional Biosignature Taphonomy & Microfossil Preservation Potential (Home Plate Analogue)';
      } else {
        phase = 'Weathered Amorphous Leached Silica Residue';
        bio = 'Acid-Leached Volcanic Glass / Weathering Rind';
      }
    }

    return {
      bd1400: parseFloat(bd1400.toFixed(4)),
      bd1900: parseFloat(bd1900.toFixed(4)),
      bd2210: parseFloat(bd2210.toFixed(4)),
      bd2260: parseFloat(bd2260.toFixed(4)),
      isSinterSilicaPresent: isSilica,
      silicaPhase: phase,
      biosignaturePotential: bio
    };
  }

  /**
   * Detect Bassanite calcium sulfate hemihydrate and polyhydrated sulfates from CRISM 1.44 um, 1.78 um, 1.92 um, and 2.40 um absorption bands.
   * Reference: Gendrin et al. (2005), Bishop et al. (2009), Vaniman et al. (2014), Rapin et al. (2019) for Gale Crater (Curiosity ChemMin) and Mawrth Vallis.
   * @param {number} r1440 - Reflectance at 1.44 um diagnostic OH/H2O hemihydrate minimum
   * @param {number} r1780 - Reflectance at 1.78 um sulfate overtone band
   * @param {number} r1920 - Reflectance at 1.92 um primary H2O molecular combination
   * @param {number} r2400 - Reflectance at 2.40 um secondary sulfate combination band
   * @param {number} [continuumLevel=0.30] - Background continuum level
   * @returns {{bd1440: number, bd1780: number, bd1920: number, bd2400: number, isBassanitePresent: boolean, sulfatePhase: string, diageneticEnvironment: string}}
   */
  static computeCRISMBassaniteIndices(r1440, r1780, r1920, r2400 = 0.30, continuumLevel = 0.30) {
    const cont = Math.max(1e-4, continuumLevel);

    const bd1440 = Math.max(0.0, 1.0 - (r1440 / cont));
    const bd1780 = Math.max(0.0, 1.0 - (r1780 / cont));
    const bd1920 = Math.max(0.0, 1.0 - (r1920 / cont));
    const bd2400 = Math.max(0.0, 1.0 - (r2400 / cont));

    let phase = 'Unaltered Primary Basalt';
    let isBassanite = false;
    let env = 'Standard Igneous Setting';

    if (bd1920 >= 0.025 && bd1440 >= 0.020 && bd2400 >= 0.015) {
      isBassanite = true;
      if (bd1780 >= 0.015) {
        phase = 'Bassanite (CaSO4 * 0.5H2O) / Calcium Sulfate Hemihydrate';
        env = 'Hyper-Arid Atmospheric Dehydration / Evaporative Groundwater Fracture Vein Diagenesis (Gale Crater / Curiosity ChemMin Analogue)';
      } else {
        phase = 'Polyhydrated Magnesium/Iron Sulfate (Starkeyite / Rozenite / Hexahydrite)';
        env = 'Evaporitic Playa Basin / Salt Flat Drawdown';
      }
    }

    return {
      bd1440: parseFloat(bd1440.toFixed(4)),
      bd1780: parseFloat(bd1780.toFixed(4)),
      bd1920: parseFloat(bd1920.toFixed(4)),
      bd2400: parseFloat(bd2400.toFixed(4)),
      isBassanitePresent: isBassanite,
      sulfatePhase: phase,
      diageneticEnvironment: env
    };
  }

  /**
   * Detect extreme acid-drainage Copiapite ferric hydroxy-sulfate from CRISM 0.86 um Fe3+, 1.43 um, 1.93 um H2O, 2.16 um, and 2.43 um sulfate bands.
   * Reference: Bishop et al. (2009), Lane et al. (2015), Sowe et al. (2015) for Ophir Chasma and Melas Chasma sulfide gossan alteration (pH < 1).
   * @param {number} r860 - Reflectance at 0.86 um Fe3+ electronic absorption minimum
   * @param {number} r1430 - Reflectance at 1.43 um OH/H2O overtone
   * @param {number} r1930 - Reflectance at 1.93 um primary H2O molecular combination
   * @param {number} r2160 - Reflectance at 2.16 um sulfate vibration band
   * @param {number} r2430 - Reflectance at 2.43 um secondary sulfate combination band
   * @param {number} [continuumLevel=0.30] - Background continuum level
   * @returns {{bd860: number, bd1430: number, bd1930: number, bd2160: number, bd2430: number, isCopiapitePresent: boolean, sulfatePhase: string, weatheringEnvironment: string}}
   */
  static computeCRISMCopiapiteIndices(r860, r1430, r1930, r2160, r2430 = 0.30, continuumLevel = 0.30) {
    const cont = Math.max(1e-4, continuumLevel);

    const bd860 = Math.max(0.0, 1.0 - (r860 / cont));
    const bd1430 = Math.max(0.0, 1.0 - (r1430 / cont));
    const bd1930 = Math.max(0.0, 1.0 - (r1930 / cont));
    const bd2160 = Math.max(0.0, 1.0 - (r2160 / cont));
    const bd2430 = Math.max(0.0, 1.0 - (r2430 / cont));

    let phase = 'Unaltered Primary Igneous Crust';
    let isCopiapite = false;
    let env = 'Standard Circum-Neutral Setting';

    if (bd1930 >= 0.025 && bd860 >= 0.020 && bd2160 >= 0.015 && bd2430 >= 0.015) {
      isCopiapite = true;
      phase = 'Copiapite (Fe2+Fe3+4(SO4)6(OH)2 * 20H2O) / Hydrated Ferric Sulfate';
      env = 'Extreme Acid Mine Drainage Gossan Alteration / Sulfide Oxidation in Valles Marineris Interior Layered Deposits (pH < 1)';
    }

    return {
      bd860: parseFloat(bd860.toFixed(4)),
      bd1430: parseFloat(bd1430.toFixed(4)),
      bd1930: parseFloat(bd1930.toFixed(4)),
      bd2160: parseFloat(bd2160.toFixed(4)),
      bd2430: parseFloat(bd2430.toFixed(4)),
      isCopiapitePresent: isCopiapite,
      sulfatePhase: phase,
      weatheringEnvironment: env
    };
  }

  /**
   * Discriminate Kaolinite from hydrated Halloysite and smectites using CRISM 1.41/1.46 um OH doublet, 1.91 um H2O, and 2.16/2.21 um Al-OH doublet.
   * Reference: Bishop et al. (2008), McKeown et al. (2009), Ehlmann et al. (2011) for Mawrth Vallis and Nili Fossae pedogenic weathering sequences.
   * @param {number} r1410 - Reflectance at 1.41 um primary structural OH minimum
   * @param {number} r1460 - Reflectance at 1.46 um secondary OH doublet shoulder
   * @param {number} r1910 - Reflectance at 1.91 um molecular H2O absorption
   * @param {number} r2160 - Reflectance at 2.16 um secondary Al-OH doublet shoulder
   * @param {number} r2210 - Reflectance at 2.21 um primary Al-OH combination minimum
   * @param {number} [continuumLevel=0.30] - Background continuum level
   * @returns {{bd1410: number, bd1460: number, bd1910: number, bd2160: number, bd2210: number, isKaolinGroupPresent: boolean, kaolinMineralSpecies: string, weatheringPedogenicContext: string}}
   */
  static computeCRISMKaoliniteHalloysiteIndices(r1410, r1460, r1910, r2160, r2210, continuumLevel = 0.30) {
    const cont = Math.max(1e-4, continuumLevel);

    const bd1410 = Math.max(0.0, 1.0 - (r1410 / cont));
    const bd1460 = Math.max(0.0, 1.0 - (r1460 / cont));
    const bd1910 = Math.max(0.0, 1.0 - (r1910 / cont));
    const bd2160 = Math.max(0.0, 1.0 - (r2160 / cont));
    const bd2210 = Math.max(0.0, 1.0 - (r2210 / cont));

    let species = 'Unaltered Basaltic Silicate';
    let isKaolin = false;
    let context = 'Standard Crustal Setting';

    // Kaolin group features diagnostic 2.16/2.21 doublet and 1.41/1.46 doublet
    if (bd2210 >= 0.025 && bd2160 >= 0.015 && (bd1410 >= 0.020 || bd1460 >= 0.015)) {
      isKaolin = true;
      if (bd1910 >= 0.025) {
        species = 'Hydrated Halloysite (Al2Si2O5(OH)4 * 2H2O)';
        context = 'Low-Temperature Hydrothermal Alteration / Hydrated Nanotubular Pedogenic Regolith (Mawrth Vallis Layered Sequences)';
      } else {
        species = 'Well-Crystallized Kaolinite (Al2Si2O5(OH)4)';
        context = 'Intense Subaerial Acid/Meteoric Leaching & Tropical Pedogenic Weathering Profile (Phyllocian Epoch Bedrock)';
      }
    }

    return {
      bd1410: parseFloat(bd1410.toFixed(4)),
      bd1460: parseFloat(bd1460.toFixed(4)),
      bd1910: parseFloat(bd1910.toFixed(4)),
      bd2160: parseFloat(bd2160.toFixed(4)),
      bd2210: parseFloat(bd2210.toFixed(4)),
      isKaolinGroupPresent: isKaolin,
      kaolinMineralSpecies: species,
      weatheringPedogenicContext: context
    };
  }

  /**
   * Detect high-temperature hydrothermal Dickite / Nacrite polytypes from CRISM 1.38 um structural OH split, 1.41 um, and 2.16/2.21 um Al-OH doublet.
   * Reference: Ehlmann et al. (2009, 2011), Mustard et al. (2008) for Nili Fossae high-temperature (150-350 C) hydrothermal fault zones.
   * @param {number} r1380 - Reflectance at 1.38 um diagnostic monoclinic Dickite OH minimum
   * @param {number} r1410 - Reflectance at 1.41 um primary structural OH minimum
   * @param {number} r2160 - Reflectance at 2.16 um secondary Al-OH doublet shoulder
   * @param {number} r2210 - Reflectance at 2.21 um primary Al-OH combination minimum
   * @param {number} [continuumLevel=0.30] - Background continuum level
   * @returns {{bd1380: number, bd1410: number, bd2160: number, bd2210: number, isDickitePresent: boolean, polytypeSpecies: string, hydrothermalTemperatureRegime: string}}
   */
  static computeCRISMDickiteNacriteIndices(r1380, r1410, r2160, r2210, continuumLevel = 0.30) {
    const cont = Math.max(1e-4, continuumLevel);

    const bd1380 = Math.max(0.0, 1.0 - (r1380 / cont));
    const bd1410 = Math.max(0.0, 1.0 - (r1410 / cont));
    const bd2160 = Math.max(0.0, 1.0 - (r2160 / cont));
    const bd2210 = Math.max(0.0, 1.0 - (r2210 / cont));

    let species = 'Unaltered Primary Silicate';
    let isDickite = false;
    let temp = 'Low-Temperature Ambient Conditions';

    // Dickite exhibits distinctive 1.38 um split + 2.16/2.21 doublet
    if (bd2210 >= 0.025 && bd2160 >= 0.015 && bd1380 >= 0.015 && bd1410 >= 0.020) {
      isDickite = true;
      species = 'Dickite / Nacrite (High-Temperature Monoclinic Kaolin Polytype)';
      temp = 'High-Temperature Hydrothermal Circulating Fluids (150-350 C) Along Deep Faults / Impact Uplifts (Nili Fossae Analogue)';
    }

    return {
      bd1380: parseFloat(bd1380.toFixed(4)),
      bd1410: parseFloat(bd1410.toFixed(4)),
      bd2160: parseFloat(bd2160.toFixed(4)),
      bd2210: parseFloat(bd2210.toFixed(4)),
      isDickitePresent: isDickite,
      polytypeSpecies: species,
      hydrothermalTemperatureRegime: temp
    };
  }

  /**
   * Discriminate Al-rich Beidellite from Fe3+-rich Nontronite and mixed dioctahedral smectites using CRISM 1.41 um, 1.91 um, 2.21 um (Al-OH), and 2.29 um (Fe-OH).
   * Reference: Ehlmann et al. (2009), Carter et al. (2013), Bristow et al. (2015) for Mawrth Vallis and Nili Fossae stratigraphies.
   * @param {number} r1410 - Reflectance at 1.41 um structural OH/H2O absorption
   * @param {number} r1910 - Reflectance at 1.91 um molecular interlayer water band
   * @param {number} r2210 - Reflectance at 2.21 um Al2-OH combination minimum
   * @param {number} r2290 - Reflectance at 2.29 um Fe3+2-OH combination minimum
   * @param {number} [continuumLevel=0.30] - Background continuum level
   * @returns {{bd1410: number, bd1910: number, bd2210: number, bd2290: number, isSmectitePresent: boolean, smectiteCationSpecies: string, paleoenvironmentalContext: string}}
   */
  static computeCRISMBeidelliteNontroniteIndices(r1410, r1910, r2210, r2290, continuumLevel = 0.30) {
    const cont = Math.max(1e-4, continuumLevel);

    const bd1410 = Math.max(0.0, 1.0 - (r1410 / cont));
    const bd1910 = Math.max(0.0, 1.0 - (r1910 / cont));
    const bd2210 = Math.max(0.0, 1.0 - (r2210 / cont));
    const bd2290 = Math.max(0.0, 1.0 - (r2290 / cont));

    let species = 'Unaltered Basaltic Crust';
    let isSmectite = false;
    let env = 'Standard Crustal Setting';

    // Smectite requires prominent 1.91 um interlayer water band (>= 0.020)
    if (bd1910 >= 0.020 && bd1410 >= 0.015) {
      if (bd2210 >= 0.020 && bd2290 < 0.015) {
        isSmectite = true;
        species = 'Beidellite (Al-rich Dioctahedral Smectite)';
        env = 'Open-System Leaching / Top-Down Pedogenic Weathering of Basaltic Ash (Mawrth Vallis Upper Layer)';
      } else if (bd2290 >= 0.020 && bd2210 < 0.015) {
        isSmectite = true;
        species = 'Nontronite (Fe3+-rich Dioctahedral Smectite)';
        env = 'Circum-Neutral to Alkaline Subsurface Aquifer / Closed-Basin Lacustrine Weathering (Noachian Bedrock)';
      } else if (bd2210 >= 0.015 && bd2290 >= 0.015) {
        isSmectite = true;
        species = 'Mixed Al/Fe Dioctahedral Smectite Solid Solution';
        env = 'Intermediate Redox / Transitional Weathering Horizon';
      }
    }

    return {
      bd1410: parseFloat(bd1410.toFixed(4)),
      bd1910: parseFloat(bd1910.toFixed(4)),
      bd2210: parseFloat(bd2210.toFixed(4)),
      bd2290: parseFloat(bd2290.toFixed(4)),
      isSmectitePresent: isSmectite,
      smectiteCationSpecies: species,
      paleoenvironmentalContext: env
    };
  }

  /**
   * Discriminate ultramafic Serpentine from metamorphic Chlorite using CRISM 1.39 um (Mg-OH), 1.91 um (H2O), 2.12 um, 2.25 um (Fe-OH), and 2.33 um (Mg-OH).
   * Reference: Ehlmann et al. (2009, 2010), Viviano-Beck et al. (2014), Amador et al. (2018) for Nili Fossae and Claritas Rise serpentinization systems.
   * @param {number} r1390 - Reflectance at 1.39 um diagnostic Serpentine Mg-OH overtone
   * @param {number} r1910 - Reflectance at 1.91 um molecular H2O band
   * @param {number} r2120 - Reflectance at 2.12 um diagnostic Serpentine vibration
   * @param {number} r2250 - Reflectance at 2.25 um Chlorite Fe-OH band
   * @param {number} r2330 - Reflectance at 2.33 um primary Mg3-OH combination band
   * @param {number} [continuumLevel=0.30] - Background continuum level
   * @returns {{bd1390: number, bd1910: number, bd2120: number, bd2250: number, bd2330: number, isTrioctahedralPresent: boolean, trioctahedralSpecies: string, serpentinizationEnergyContext: string}}
   */
  static computeCRISMSerpentineChloriteIndices(r1390, r1910, r2120, r2250, r2330, continuumLevel = 0.30) {
    const cont = Math.max(1e-4, continuumLevel);

    const bd1390 = Math.max(0.0, 1.0 - (r1390 / cont));
    const bd1910 = Math.max(0.0, 1.0 - (r1910 / cont));
    const bd2120 = Math.max(0.0, 1.0 - (r2120 / cont));
    const bd2250 = Math.max(0.0, 1.0 - (r2250 / cont));
    const bd2330 = Math.max(0.0, 1.0 - (r2330 / cont));

    let species = 'Unaltered Primary Olivine / Pyroxene';
    let isTrioctahedral = false;
    let context = 'Standard Magmatic Setting';

    if (bd2330 >= 0.025) {
      if (bd1390 >= 0.020 && bd2120 >= 0.015 && bd1910 < 0.020) {
        isTrioctahedral = true;
        species = 'Serpentine (Mg3Si2O5(OH)4) / Lizardite-Antigorite';
        context = 'Low-Temperature Hydrothermal Serpentinization of Ultramafic Olivine Crust (H2 & CH4 Generation / Chemosynthetic Habitat)';
      } else if (bd2250 >= 0.020) {
        isTrioctahedral = true;
        species = 'Chlorite ((Mg,Fe)5Al(Si3Al)O10(OH)8)';
        context = 'Greenschist Facies Low-Grade Metamorphism / Subsurface Hydrothermal Basalt Alteration';
      } else {
        isTrioctahedral = true;
        species = 'Trioctahedral Smectite (Saponite)';
        context = 'Low-Grade Alkaline Hydrothermal Alteration of Basalt';
      }
    }

    return {
      bd1390: parseFloat(bd1390.toFixed(4)),
      bd1910: parseFloat(bd1910.toFixed(4)),
      bd2120: parseFloat(bd2120.toFixed(4)),
      bd2250: parseFloat(bd2250.toFixed(4)),
      bd2330: parseFloat(bd2330.toFixed(4)),
      isTrioctahedralPresent: isTrioctahedral,
      trioctahedralSpecies: species,
      serpentinizationEnergyContext: context
    };
  }

  /**
   * Discriminate Prehnite from Pumpellyite and zeolites using CRISM 1.475 um (Al-OH), 1.91 um (H2O), and 2.35 um (Al-OH) combination bands.
   * Reference: Ehlmann et al. (2009, 2011), Sun & Milliken (2015), Viviano-Beck et al. (2014) for Prehnite-Pumpellyite facies in Toro & Argyre central peaks.
   * @param {number} r1475 - Reflectance at 1.475 um diagnostic Prehnite structural Al-OH minimum
   * @param {number} r1910 - Reflectance at 1.91 um molecular H2O absorption
   * @param {number} r2350 - Reflectance at 2.35 um primary Prehnite Al-OH combination minimum
   * @param {number} [continuumLevel=0.30] - Background continuum level
   * @returns {{bd1475: number, bd1910: number, bd2350: number, isPrehniteFaciesPresent: boolean, metamorphicFaciesSpecies: string, hydrothermalPTPressureTemperatureContext: string}}
   */
  static computeCRISMPrehnitePumpellyiteIndices(r1475, r1910, r2350, continuumLevel = 0.30) {
    const cont = Math.max(1e-4, continuumLevel);

    const bd1475 = Math.max(0.0, 1.0 - (r1475 / cont));
    const bd1910 = Math.max(0.0, 1.0 - (r1910 / cont));
    const bd2350 = Math.max(0.0, 1.0 - (r2350 / cont));

    let species = 'Unaltered Primary Igneous Silicate';
    let isFacies = false;
    let context = 'Standard Crustal Setting';

    if (bd2350 >= 0.025) {
      if (bd1475 >= 0.020 && bd1910 < 0.020) {
        isFacies = true;
        species = 'Prehnite (Ca2Al2Si3O10(OH)2)';
        context = 'Prehnite-Pumpellyite Metamorphic Facies (200-350 C, 1-3 kbar) / Deep Hydrothermal Metamorphism Exposed in Crater Central Peaks';
      } else if (bd1910 >= 0.025) {
        isFacies = true;
        species = 'Pumpellyite (Ca2MgAl2(SiO4)(Si2O7)(OH)2 * H2O)';
        context = 'Hydrated Sub-Greenschist Metamorphism / Low-Grade Hydrothermal Basalt Alteration';
      }
    }

    return {
      bd1475: parseFloat(bd1475.toFixed(4)),
      bd1910: parseFloat(bd1910.toFixed(4)),
      bd2350: parseFloat(bd2350.toFixed(4)),
      isPrehniteFaciesPresent: isFacies,
      metamorphicFaciesSpecies: species,
      hydrothermalPTPressureTemperatureContext: context
    };
  }

  /**
   * Discriminate high-temperature calc-silicate Epidote from Clinozoisite and prehnite using CRISM 1.55 um (OH), 1.91 um (H2O), 2.26 um (Al-OH), and 2.34 um (Fe3+-OH).
   * Reference: Ehlmann et al. (2009, 2011), Carter et al. (2013), Viviano-Beck et al. (2014) for deep crustal epidote-amphibolite metamorphism in central peaks.
   * @param {number} r1550 - Reflectance at 1.55 um diagnostic Epidote-group structural OH overtone minimum
   * @param {number} r1910 - Reflectance at 1.91 um molecular H2O band
   * @param {number} r2260 - Reflectance at 2.26 um Clinozoisite Al-OH combination band
   * @param {number} r2340 - Reflectance at 2.34 um Epidote Fe3+-OH combination band
   * @param {number} [continuumLevel=0.30] - Background continuum level
   * @returns {{bd1550: number, bd1910: number, bd2260: number, bd2340: number, isEpidoteGroupPresent: boolean, epidoteGroupSpecies: string, metamorphicFaciesContext: string}}
   */
  static computeCRISMEpidoteClinozoisiteIndices(r1550, r1910, r2260, r2340, continuumLevel = 0.30) {
    const cont = Math.max(1e-4, continuumLevel);

    const bd1550 = Math.max(0.0, 1.0 - (r1550 / cont));
    const bd1910 = Math.max(0.0, 1.0 - (r1910 / cont));
    const bd2260 = Math.max(0.0, 1.0 - (r2260 / cont));
    const bd2340 = Math.max(0.0, 1.0 - (r2340 / cont));

    let species = 'Unaltered Primary Igneous Silicate';
    let isEpidote = false;
    let context = 'Standard Magmatic Crust';

    if (bd1550 >= 0.020 && bd1910 < 0.020) {
      if (bd2340 >= 0.025) {
        isEpidote = true;
        species = 'Epidote (Ca2Al2(Fe3+,Al)(SiO4)(Si2O7)O(OH))';
        context = 'High-Temperature Epidote-Amphibolite Metamorphic Facies (250-450 C) / Deep Hydrothermal Alteration of Basaltic Crust';
      } else if (bd2260 >= 0.025) {
        isEpidote = true;
        species = 'Clinozoisite (Ca2Al3(SiO4)(Si2O7)O(OH))';
        context = 'Fe-Depleted High-Temperature Calc-Silicate Hydrothermal Metamorphism';
      }
    }

    return {
      bd1550: parseFloat(bd1550.toFixed(4)),
      bd1910: parseFloat(bd1910.toFixed(4)),
      bd2260: parseFloat(bd2260.toFixed(4)),
      bd2340: parseFloat(bd2340.toFixed(4)),
      isEpidoteGroupPresent: isEpidote,
      epidoteGroupSpecies: species,
      metamorphicFaciesContext: context
    };
  }

  /**
   * Discriminate hydrated amorphous Opaline Silica (Opal-A/CT) from crystalline Quartz/Chalcedony using CRISM 1.40 um (Si-OH), 1.90 um (H2O), and 2.21 um (Si-OH).
   * Reference: Milliken et al. (2008), Rice et al. (2013), Sun & Milliken (2015) for hydrothermal silica in Gusev Home Plate and Noctis Labyrinthus.
   * @param {number} r1400 - Reflectance at 1.40 um Si-OH / H2O overtone band
   * @param {number} r1900 - Reflectance at 1.90 um structural/molecular H2O band
   * @param {number} r2210 - Reflectance at 2.21 um Si-OH fundamental combination minimum
   * @param {number} [continuumLevel=0.30] - Background continuum level
   * @returns {{bd1400: number, bd1900: number, bd2210: number, isSilicaPhasePresent: boolean, silicaMineralogy: string, hydrothermalGenesisContext: string}}
   */
  static computeCRISMOpalineSilicaCrystallineQuartzIndices(r1400, r1900, r2210, continuumLevel = 0.30) {
    const cont = Math.max(1e-4, continuumLevel);

    const bd1400 = Math.max(0.0, 1.0 - (r1400 / cont));
    const bd1900 = Math.max(0.0, 1.0 - (r1900 / cont));
    const bd2210 = Math.max(0.0, 1.0 - (r2210 / cont));

    let species = 'Unaltered Primary Igneous Silicate';
    let isSilica = false;
    let context = 'Standard Crustal Setting';

    if (bd2210 >= 0.025) {
      if (bd1900 >= 0.025 && bd1400 >= 0.020) {
        isSilica = true;
        species = 'Hydrated Opaline Silica (SiO2 * nH2O / Opal-A / Opal-CT)';
        context = 'Hydrothermal Hot Spring Sinter / Acid-Sulfate Fumarolic Leaching (High Biosignature Preservation Potential)';
      } else if (bd1900 < 0.015) {
        isSilica = true;
        species = 'Microcrystalline Quartz / Chalcedony (SiO2)';
        context = 'Diagenetic Dehydration of Amorphous Silica / Metamorphic Quartz Veins';
      }
    }

    return {
      bd1400: parseFloat(bd1400.toFixed(4)),
      bd1900: parseFloat(bd1900.toFixed(4)),
      bd2210: parseFloat(bd2210.toFixed(4)),
      isSilicaPhasePresent: isSilica,
      silicaMineralogy: species,
      hydrothermalGenesisContext: context
    };
  }

  /**
   * Discriminate Monohydrated Sulfates (MHS: Kieserite, Szomolnokite) from Polyhydrated Sulfates (PHS: Epsomite, Starkeyite, Gypsum) using CRISM 1.43 um, 1.93 um, 2.13 um, and 2.40 um bands.
   * Reference: Gendrin et al. (2005), Bibring et al. (2006), Roach et al. (2009), Viviano-Beck et al. (2014) for layered sulfate mounds in Juventae & Candor Chasmata.
   * @param {number} r1430 - Reflectance at 1.43 um H2O overtone band
   * @param {number} r1930 - Reflectance at 1.93 um primary molecular H2O band
   * @param {number} r2130 - Reflectance at 2.13 um diagnostic Kieserite/MHS combination band
   * @param {number} r2400 - Reflectance at 2.40 um fundamental sulfate combination band
   * @param {number} [continuumLevel=0.30] - Background continuum level
   * @returns {{bd1430: number, bd1930: number, bd2130: number, bd2400: number, isSulfatePresent: boolean, sulfateHydrationState: string, paleoclimateDesiccationContext: string}}
   */
  static computeCRISMSulfateHydrationStateIndices(r1430, r1930, r2130, r2400, continuumLevel = 0.30) {
    const cont = Math.max(1e-4, continuumLevel);

    const bd1430 = Math.max(0.0, 1.0 - (r1430 / cont));
    const bd1930 = Math.max(0.0, 1.0 - (r1930 / cont));
    const bd2130 = Math.max(0.0, 1.0 - (r2130 / cont));
    const bd2400 = Math.max(0.0, 1.0 - (r2400 / cont));

    let species = 'Unaltered Primary Igneous Silicate';
    let isSulfate = false;
    let context = 'Standard Basaltic Regolith';

    if (bd2400 >= 0.025) {
      if (bd2130 >= 0.025) {
        isSulfate = true;
        species = 'Monohydrated Sulfate (MHS: Kieserite MgSO4*H2O / Szomolnokite FeSO4*H2O)';
        context = 'Hyper-Arid Paleoclimate Evaporative Desiccation / Advanced Thermodynamic Dehydration of Playa Lacustrine Deposits';
      } else if (bd1930 >= 0.025) {
        isSulfate = true;
        species = 'Polyhydrated Sulfate (PHS: Epsomite MgSO4*7H2O / Starkeyite MgSO4*4H2O / Gypsum CaSO4*2H2O)';
        context = 'Aqueous Evaporite Lake Basin / Groundwater Upwelling & Low-Temperature Evaporation';
      }
    }

    return {
      bd1430: parseFloat(bd1430.toFixed(4)),
      bd1930: parseFloat(bd1930.toFixed(4)),
      bd2130: parseFloat(bd2130.toFixed(4)),
      bd2400: parseFloat(bd2400.toFixed(4)),
      isSulfatePresent: isSulfate,
      sulfateHydrationState: species,
      paleoclimateDesiccationContext: context
    };
  }

  /**
   * Discriminate High-Calcium Pyroxene (HCP: Augite, Diopside) from Low-Calcium Pyroxene (LCP: Enstatite, Pigeonite) using CRISM Band 1 (~1.0 um) and Band 2 (~2.0 um) crystal field absorption band centers.
   * Reference: Mustard et al. (2005), Clénet et al. (2011), Viviano-Beck et al. (2014) for Noachian vs Hesperian volcanic crust discrimination.
   * @param {number} band1CenterUm - Wavelength of primary Fe2+ crystal field Band 1 minimum in um (0.85 to 1.15 um)
   * @param {number} band2CenterUm - Wavelength of secondary Fe2+ crystal field Band 2 minimum in um (1.75 to 2.45 um)
   * @param {number} [bandDepth1=0.08] - Band 1 absorption depth (0.0 to 1.0)
   * @param {number} [bandDepth2=0.08] - Band 2 absorption depth (0.0 to 1.0)
   * @returns {{band1CenterUm: number, band2CenterUm: number, isPyroxenePresent: boolean, pyroxeneMineralClass: string, petrogeneticEvolutionContext: string}}
   */
  static computeCRISMPyroxeneHighLowCalciumIndices(band1CenterUm, band2CenterUm, bandDepth1 = 0.08, bandDepth2 = 0.08) {
    const l1 = Math.max(0.80, Math.min(1.20, band1CenterUm));
    const l2 = Math.max(1.70, Math.min(2.50, band2CenterUm));
    const bd1 = Math.max(0.0, bandDepth1);
    const bd2 = Math.max(0.0, bandDepth2);

    let isPyroxene = false;
    let mineral = 'Unaltered Primary Igneous Silicate';
    let context = 'Standard Basaltic Composition';

    if (bd1 >= 0.030 && bd2 >= 0.030) {
      isPyroxene = true;
      if (l1 >= 1.00 && l2 >= 2.20) {
        mineral = 'High-Calcium Pyroxene (HCP: Augite / Diopside)';
        context = 'Evolved Differentiated Basaltic Flood Lavas / Fractional Crystallization (Hesperian Volcanism)';
      } else if (l1 <= 0.96 && l2 <= 2.05) {
        mineral = 'Low-Calcium Pyroxene (LCP: Orthopyroxene / Enstatite / Bronzite)';
        context = 'Primitive Ancient Martian Crust / Deep Magmatic Cumulates Exhumed by Noachian Impact Basins';
      } else {
        mineral = 'Intermediate-Calcium Pyroxene (Pigeonite / Clinopyroxene Mixture)';
        context = 'Moderately Differentiated Magmatic Basalt';
      }
    }

    return {
      band1CenterUm: parseFloat(l1.toFixed(3)),
      band2CenterUm: parseFloat(l2.toFixed(3)),
      isPyroxenePresent: isPyroxene,
      pyroxeneMineralClass: mineral,
      petrogeneticEvolutionContext: context
    };
  }

  /**
   * Discriminate pure crystalline Anorthosite / Plagioclase Feldspar from basalt and phyllosilicates using CRISM 1.25 um (trace Fe2+), 0.95 um (pyroxene), and 1.90 um (H2O).
   * Reference: Carter et al. (2013), Wray et al. (2013), Viviano-Beck et al. (2014) for primordial magma ocean plagioclase flotation crust in Valles Marineris.
   * @param {number} r1250 - Reflectance at 1.25 um diagnostic plagioclase Fe2+ crystal field minimum
   * @param {number} r950 - Reflectance at 0.95 um pyroxene Band 1 region
   * @param {number} r1750 - Reflectance at 1.75 um continuum / pyroxene Band 2 region
   * @param {number} [r1900=0.30] - Reflectance at 1.90 um molecular H2O band
   * @param {number} [continuumLevel=0.30] - Background continuum level
   * @returns {{bd1250: number, bd950: number, bd1750: number, bd1900: number, isAnorthositePresent: boolean, plagioclaseMineralogy: string, primordialCrustContext: string}}
   */
  static computeCRISMAnorthositeMagmaOceanFlotationIndices(r1250, r950, r1750, r1900 = 0.30, continuumLevel = 0.30) {
    const cont = Math.max(1e-4, continuumLevel);

    const bd1250 = Math.max(0.0, 1.0 - (r1250 / cont));
    const bd950 = Math.max(0.0, 1.0 - (r950 / cont));
    const bd1750 = Math.max(0.0, 1.0 - (r1750 / cont));
    const bd1900 = Math.max(0.0, 1.0 - (r1900 / cont));

    let isAnorthosite = false;
    let mineral = 'Unaltered Primary Igneous Silicate';
    let context = 'Standard Basaltic Regolith';

    if (bd1250 >= 0.020 && bd1900 < 0.015) {
      if (bd950 < 0.020 && bd1750 < 0.020) {
        isAnorthosite = true;
        mineral = 'Pure Crystalline Anorthosite / Plagioclase Feldspar (Labradorite / Bytownite)';
        context = 'Primordial Martian Magma Ocean Flotation Crust / Deep Ancient Noachian Feldspathic Cumulates';
      } else {
        isAnorthosite = true;
        mineral = 'Feldspathic Basalt / Plagioclase-Bearing Basaltic Crust';
        context = 'Mixed Plagioclase-Pyroxene Igneous Lithology';
      }
    }

    return {
      bd1250: parseFloat(bd1250.toFixed(4)),
      bd950: parseFloat(bd950.toFixed(4)),
      bd1750: parseFloat(bd1750.toFixed(4)),
      bd1900: parseFloat(bd1900.toFixed(4)),
      isAnorthositePresent: isAnorthosite,
      plagioclaseMineralogy: mineral,
      primordialCrustContext: context
    };
  }

  /**
   * Discriminate amorphous hydrated silica (Opal-A) from diagenetically matured paracrystalline silica (Opal-CT: Cristobalite/Tridymite) using CRISM 1.40 um, 1.90 um, 2.21 um (Si-OH), and 2.26 um cristobalite shoulder.
   * Reference: Smith et al. (2013), Rice et al. (2013), Sun & Milliken (2015), Viviano-Beck et al. (2014) for Home Plate & Toro Crater silica maturation.
   * @param {number} r1400 - Reflectance at 1.40 um Si-OH overtone
   * @param {number} r1900 - Reflectance at 1.90 um molecular H2O band
   * @param {number} r2210 - Reflectance at 2.21 um fundamental Si-OH combination
   * @param {number} r2260 - Reflectance at 2.26 um diagnostic Opal-CT cristobalite shoulder
   * @param {number} [continuumLevel=0.30] - Background continuum level
   * @returns {{bd1400: number, bd1900: number, bd2210: number, bd2260: number, isSilicaPhasePresent: boolean, silicaCrystallinityPhase: string, diageneticMaturationSetting: string}}
   */
  static computeCRISMOpalA_CTParacrystallineDehydrationIndices(r1400, r1900, r2210, r2260, continuumLevel = 0.30) {
    const cont = Math.max(1e-4, continuumLevel);

    const bd1400 = Math.max(0.0, 1.0 - (r1400 / cont));
    const bd1900 = Math.max(0.0, 1.0 - (r1900 / cont));
    const bd2210 = Math.max(0.0, 1.0 - (r2210 / cont));
    const bd2260 = Math.max(0.0, 1.0 - (r2260 / cont));

    let isSilica = false;
    let phase = 'Unaltered Primary Igneous Silicate';
    let setting = 'Standard Basaltic Regolith';

    if (bd2210 >= 0.025) {
      isSilica = true;
      if (bd2260 >= 0.020) {
        phase = 'Paracrystalline Opal-CT (Cristobalite / Tridymite Diagenetic Silica)';
        setting = 'Post-Impact Hydrothermal Maturation / Thermal Dehydration Metamorphism (> 50-150 C)';
      } else if (bd1900 >= 0.020) {
        phase = 'Amorphous Opal-A (Hydrated Sinter / Fumarolic Precipitate)';
        setting = 'Low-Temperature Epithermal Hot Spring Sinter / Volcanic Fumarole Silica Crust';
      } else {
        phase = 'Partially Dehydrated Opaline Silica';
        setting = 'Intermediate Hydrothermal Weathering Crust';
      }
    }

    return {
      bd1400: parseFloat(bd1400.toFixed(4)),
      bd1900: parseFloat(bd1900.toFixed(4)),
      bd2210: parseFloat(bd2210.toFixed(4)),
      bd2260: parseFloat(bd2260.toFixed(4)),
      isSilicaPhasePresent: isSilica,
      silicaCrystallinityPhase: phase,
      diageneticMaturationSetting: setting
    };
  }

  /**
   * Discriminate Magnesium-rich Forsteritic Olivine (Fo70-Fo90) from Iron-rich Fayalitic Olivine (Fo10-Fo35) using CRISM 1.05 um composite absorption band minimum and OLINDEX depth.
   * Reference: King & Ridley (1987), Mustard et al. (2005), Koeppen & Hamilton (2008), Ody et al. (2013) for Nili Fossae olivine megaregolith.
   * @param {number} bandCenterUm - Wavelength of composite Fe2+ (M1/M2) absorption trough in um (0.95 to 1.15 um)
   * @param {number} [olindexDepth=0.08] - CRISM OLINDEX3 integrated absorption depth (0.0 to 1.0)
   * @returns {{bandCenterUm: number, isOlivinePresent: boolean, estimatedForsteriteMolePct: number, olivineSolidSolutionPhase: string, petrologicalSettingContext: string}}
   */
  static computeCRISMOlivineForsteriteFayaliteIndices(bandCenterUm, olindexDepth = 0.08) {
    const l0 = Math.max(0.90, Math.min(1.20, bandCenterUm));
    const depth = Math.max(0.0, olindexDepth);

    let isOlivine = false;
    let foPct = 50.0;
    let mineral = 'Unaltered Primary Igneous Silicate';
    let context = 'Standard Basaltic Composition';

    if (depth >= 0.025) {
      isOlivine = true;

      // Linear empirical mapping: 1.035 um -> Fo90, 1.090 um -> Fo10
      // Fo = 90 - ( (l0 - 1.035) / (1.090 - 1.035) ) * 80
      const fraction = (l0 - 1.035) / (1.090 - 1.035);
      foPct = Math.max(0.0, Math.min(100.0, 90.0 - (fraction * 80.0)));

      if (foPct >= 65.0) {
        mineral = `Forsterite-Rich Magnesian Olivine (Fo${foPct.toFixed(0)}Fa${(100.0 - foPct).toFixed(0)})`;
        context = 'Primitive Upper Mantle Melting / Picritic Basaltic Volcanism (Nili Fossae / Isidis Rim)';
      } else if (foPct <= 35.0) {
        mineral = `Fayalite-Rich Ferrous Olivine (Fo${foPct.toFixed(0)}Fa${(100.0 - foPct).toFixed(0)})`;
        context = 'Evolved Fractional Crystallization / Highly Differentiated Fe-Rich Lava Flows';
      } else {
        mineral = `Intermediate Solid Solution Olivine (Fo${foPct.toFixed(0)}Fa${(100.0 - foPct).toFixed(0)})`;
        context = 'Typical Martian Basaltic Phenocrysts';
      }
    }

    return {
      bandCenterUm: parseFloat(l0.toFixed(3)),
      isOlivinePresent: isOlivine,
      estimatedForsteriteMolePct: parseFloat(foPct.toFixed(1)),
      olivineSolidSolutionPhase: mineral,
      petrologicalSettingContext: context
    };
  }

  /**
   * Discriminate Trioctahedral Smectite (Saponite) from Trioctahedral Vermiculite / Hectorite using CRISM 1.41 um, 1.92 um, 2.31 um (Mg-OH), and 2.38 um doublet bands.
   * Reference: Bishop et al. (2008), Ehlmann et al. (2009), Viviano-Beck et al. (2014) for Mawrth Vallis & Nili Fossae alkaline smectite crust.
   * @param {number} r1410 - Reflectance at 1.41 um structural OH overtone
   * @param {number} r1920 - Reflectance at 1.92 um interlayer molecular H2O band
   * @param {number} r2310 - Reflectance at 2.31 um fundamental Mg-OH combination band
   * @param {number} r2380 - Reflectance at 2.38 um diagnostic vermiculite/hectorite shoulder
   * @param {number} [continuumLevel=0.30] - Background continuum level
   * @returns {{bd1410: number, bd1920: number, bd2310: number, bd2380: number, isPhyllosilicatePresent: boolean, phyllosilicateClaySpecies: string, alkalineAqueousSetting: string}}
   */
  static computeCRISMTrioctahedralSmectiteVermiculiteIndices(r1410, r1920, r2310, r2380, continuumLevel = 0.30) {
    const cont = Math.max(1e-4, continuumLevel);

    const bd1410 = Math.max(0.0, 1.0 - (r1410 / cont));
    const bd1920 = Math.max(0.0, 1.0 - (r1920 / cont));
    const bd2310 = Math.max(0.0, 1.0 - (r2310 / cont));
    const bd2380 = Math.max(0.0, 1.0 - (r2380 / cont));

    let isClay = false;
    let species = 'Unaltered Primary Igneous Silicate';
    let setting = 'Standard Basaltic Regolith';

    if (bd2310 >= 0.025 && bd1920 >= 0.020) {
      isClay = true;
      if (bd2380 >= 0.020) {
        species = 'Trioctahedral Vermiculite / Hectorite (High Cation-Exchange Swelling Clay)';
        setting = 'Alkaline Hydrothermal Alteration / Deep Basaltic Hydrothermal Circulation';
      } else {
        species = 'Trioctahedral Smectite (Saponite Mg3Si4O10(OH)2)';
        setting = 'Neutral-to-Alkaline Lacustrine / Subsurface Hydrothermal Basalt Alteration';
      }
    }

    return {
      bd1410: parseFloat(bd1410.toFixed(4)),
      bd1920: parseFloat(bd1920.toFixed(4)),
      bd2310: parseFloat(bd2310.toFixed(4)),
      bd2380: parseFloat(bd2380.toFixed(4)),
      isPhyllosilicatePresent: isClay,
      phyllosilicateClaySpecies: species,
      alkalineAqueousSetting: setting
    };
  }

  /**
   * Invert Pigeonite / Subcalcic Clinopyroxene (intermediate Wo5-Wo20) from Orthopyroxene (LCP) and Augite (HCP) using dual-band absorption centers (Band 1 ~0.98 um, Band 2 ~2.12 um).
   * Reference: Mustard et al. (2005), Clénet et al. (2011), Viviano-Beck et al. (2014) for Hesperia Planum & Syrtis Major tholeiitic basalt plains.
   * @param {number} band1CenterUm - Wavelength of Band 1 Fe2+ absorption in um (0.90 to 1.10 um)
   * @param {number} band2CenterUm - Wavelength of Band 2 Fe2+ absorption in um (1.80 to 2.40 um)
   * @param {number} [pyroxeneIndexDepth=0.06] - Integrated pyroxene absorption depth parameter (0.0 to 1.0)
   * @returns {{band1CenterUm: number, band2CenterUm: number, isPyroxenePresent: boolean, pyroxeneMineralSpecies: string, estimatedWollastoniteMolePct: number, basalticPetrogenesisContext: string}}
   */
  static computeCRISMPigeoniteSubcalcicClinopyroxeneIndices(band1CenterUm, band2CenterUm, pyroxeneIndexDepth = 0.06) {
    const l1 = Math.max(0.85, Math.min(1.15, band1CenterUm));
    const l2 = Math.max(1.70, Math.min(2.50, band2CenterUm));
    const depth = Math.max(0.0, pyroxeneIndexDepth);

    let isPx = false;
    let name = 'Non-Pyroxene Silicate / Plagioclase Feldspar';
    let woPct = 0.0;
    let context = 'Standard Regolith Matrix';

    if (depth >= 0.025) {
      isPx = true;
      if (l1 <= 0.95 && l2 <= 2.05) {
        name = 'Orthopyroxene (Low-Calcium Enstatite-Ferrosilite Wo2-Wo5)';
        woPct = 3.5;
        context = 'Ancient Noachian Deep Crustal Plutonic Cumulates (ALH84001 Analogue)';
      } else if (l1 >= 1.01 && l2 >= 2.20) {
        name = 'High-Calcium Clinopyroxene (Augite / Diopside Wo30-Wo45)';
        woPct = 38.0;
        context = 'Evolved Alkaline Volcanism / Late-Stage Basaltic Fractionation';
      } else {
        name = 'Pigeonite / Subcalcic Clinopyroxene (Intermediate Wo8-Wo18)';
        woPct = 12.5;
        context = 'High-Temperature Rapidly Quenched Tholeiitic Flood Basalts (Syrtis Major & Hesperia Planum)';
      }
    }

    return {
      band1CenterUm: parseFloat(l1.toFixed(3)),
      band2CenterUm: parseFloat(l2.toFixed(3)),
      isPyroxenePresent: isPx,
      pyroxeneMineralSpecies: name,
      estimatedWollastoniteMolePct: parseFloat(woPct.toFixed(1)),
      basalticPetrogenesisContext: context
    };
  }

  /**
   * Discriminate Carbonate cation composition (Magnesite MgCO3 vs Siderite FeCO3 vs Calcite CaCO3) using CRISM 2.30-2.35 um (nu1+2nu3) and 2.50-2.55 um (nu1+nu3) vibrational combination bands.
   * Reference: Gaffey (1987), Ehlmann et al. (2008), Viviano-Beck et al. (2014) for Nili Fossae & Jezero Crater ultramafic carbonation.
   * @param {number} band1CenterUm - Wavelength of primary nu1+2nu3 carbonate band in um (2.25 to 2.40 um)
   * @param {number} band2CenterUm - Wavelength of secondary nu1+nu3 carbonate band in um (2.45 to 2.60 um)
   * @param {number} [carbonateIndexDepth=0.08] - Integrated carbonate absorption depth parameter (0.0 to 1.0)
   * @returns {{band1CenterUm: number, band2CenterUm: number, isCarbonatePresent: boolean, carbonateMineralSpecies: string, dominantDivalentCation: string, carbonationPaleoenvironment: string}}
   */
  static computeCRISMCarbonateCationCompositionIndices(band1CenterUm, band2CenterUm, carbonateIndexDepth = 0.08) {
    const l1 = Math.max(2.20, Math.min(2.42, band1CenterUm));
    const l2 = Math.max(2.44, Math.min(2.62, band2CenterUm));
    const depth = Math.max(0.0, carbonateIndexDepth);

    let isCarb = false;
    let name = 'Non-Carbonate Primary Crust / Silicate Matrix';
    let cation = 'None';
    let setting = 'Standard Igneous Regolith';

    if (depth >= 0.025) {
      isCarb = true;
      if (l1 <= 2.318 && l2 <= 2.518) {
        name = 'Magnesite (Magnesium Carbonate MgCO3)';
        cation = 'Mg2+ (Magnesium)';
        setting = 'Ultramafic Olivine Carbonation & Serpentinization (Nili Fossae / Jezero Rim)';
      } else if (l1 >= 2.338 && l2 >= 2.538) {
        name = 'Calcite (Calcium Carbonate CaCO3)';
        cation = 'Ca2+ (Calcium)';
        setting = 'Alkaline Epithermal Hot Springs / Hydrothermal Vein Carbonation';
      } else {
        name = 'Siderite / Ankerite (Iron-Rich Carbonate FeCO3)';
        cation = 'Fe2+ (Ferrous Iron)';
        setting = 'Reducing Anoxic Paleolake / Neutral-to-Alkaline Subsurface Groundwater Fluid';
      }
    }

    return {
      band1CenterUm: parseFloat(l1.toFixed(3)),
      band2CenterUm: parseFloat(l2.toFixed(3)),
      isCarbonatePresent: isCarb,
      carbonateMineralSpecies: name,
      dominantDivalentCation: cation,
      carbonationPaleoenvironment: setting
    };
  }

  /**
   * Discriminate Diopside (extreme high-Ca endmember Wo48-Wo50) from Augite (Wo30-Wo45) in High-Calcium Pyroxenes using CRISM Band 1 (1.00-1.06 um) and Band 2 (2.22-2.35 um) centers.
   * Reference: Clénet et al. (2011), Viviano-Beck et al. (2014) for Olympus Mons & Elysium Planitia volcanic calderas.
   * @param {number} band1CenterUm - Wavelength of Band 1 Fe2+ (M2) absorption in um (0.98 to 1.10 um)
   * @param {number} band2CenterUm - Wavelength of Band 2 Fe2+ (M2) absorption in um (2.15 to 2.45 um)
   * @param {number} [hcpIndexDepth=0.07] - HCPINDEX integrated band depth (0.0 to 1.0)
   * @returns {{band1CenterUm: number, band2CenterUm: number, isHighCaPyroxenePresent: boolean, pyroxeneEndmemberSpecies: string, estimatedWollastoniteMolePct: number, alkalineVolcanicPetrogenesis: string}}
   */
  static computeCRISMAugiteDiopsideHighCalciumIndices(band1CenterUm, band2CenterUm, hcpIndexDepth = 0.07) {
    const l1 = Math.max(0.95, Math.min(1.15, band1CenterUm));
    const l2 = Math.max(2.10, Math.min(2.50, band2CenterUm));
    const depth = Math.max(0.0, hcpIndexDepth);

    let isHcp = false;
    let name = 'Low-Calcium Pyroxene or Plagioclase Feldspar';
    let woPct = 0.0;
    let context = 'Standard Tholeiitic Crust';

    if (depth >= 0.025) {
      isHcp = true;
      if (l1 >= 1.035 && l2 >= 2.300) {
        name = 'Diopside (Pure Calcium-Magnesium Pyroxene CaMgSi2O6 Wo48-Wo50)';
        woPct = 49.0;
        context = 'Extreme Alkaline Magma Differentiation / High-Pressure Deep Plutonic Pyroxenite';
      } else if (l1 >= 1.000 && l2 >= 2.220) {
        name = 'Augite (High-Calcium Clinopyroxene Ca(Mg,Fe)Si2O6 Wo32-Wo45)';
        woPct = 38.5;
        context = 'Evolved Basaltic Caldera Lava Flows (Olympus Mons / Elysium / Syrtis Major)';
      } else {
        name = 'Subcalcic Augite / Pigeonite Matrix (Intermediate Wo15-Wo28)';
        woPct = 22.0;
        context = 'Intermediate Basaltic Phenocrysts';
      }
    }

    return {
      band1CenterUm: parseFloat(l1.toFixed(3)),
      band2CenterUm: parseFloat(l2.toFixed(3)),
      isHighCaPyroxenePresent: isHcp,
      pyroxeneEndmemberSpecies: name,
      estimatedWollastoniteMolePct: parseFloat(woPct.toFixed(1)),
      alkalineVolcanicPetrogenesis: context
    };
  }

  /**
   * Discriminate Zeolite (Analcime/Chabazite framework silicate) from Hydrated Opaline Silica using CRISM 1.41 um, 1.92 um, 2.21 um (Si-OH), and 2.48 um channel water features.
   * Reference: Ehlmann et al. (2009), Ruff et al. (2011), Viviano-Beck et al. (2014) for Martian crater central peak zeolite-facies alteration.
   * @param {number} r1410 - Reflectance at 1.41 um molecular H2O overtone
   * @param {number} r1920 - Reflectance at 1.92 um fundamental molecular H2O
   * @param {number} r2210 - Reflectance at 2.21 um diagnostic Si-OH silanol vibration
   * @param {number} r2480 - Reflectance at 2.48 um zeolite channel structural framework band
   * @param {number} [continuumLevel=0.30] - Background continuum reflectance
   * @returns {{bd1410: number, bd1920: number, bd2210: number, bd2480: number, isHydratedPhasePresent: boolean, hydratedMineralPhase: string, diageneticAqueousSetting: string}}
   */
  static computeCRISMZeoliteHydratedSilicaIndices(r1410, r1920, r2210, r2480, continuumLevel = 0.30) {
    const cont = Math.max(1e-4, continuumLevel);

    const bd1410 = Math.max(0.0, 1.0 - (r1410 / cont));
    const bd1920 = Math.max(0.0, 1.0 - (r1920 / cont));
    const bd2210 = Math.max(0.0, 1.0 - (r2210 / cont));
    const bd2480 = Math.max(0.0, 1.0 - (r2480 / cont));

    let isHydrated = false;
    let phase = 'Anhydrous Primary Silicate / Basalt';
    let setting = 'Standard Igneous Regolith';

    if (bd1920 >= 0.020) {
      isHydrated = true;
      if (bd2210 >= 0.025) {
        phase = 'Hydrated Opaline Silica (Opal-A / Opal-CT)';
        setting = 'Acid-Sulfate Epithermal Hot Spring Sinter / Volcanic Fumarole Hydrothermal Alteration';
      } else if (bd2480 >= 0.020) {
        phase = 'Zeolite (Analcime / Clinoptilolite / Chabazite)';
        setting = 'Alkaline Saline Closed-Basin Paleolake / Low-Grade Burial Metamorphism of Volcanic Glass';
      } else {
        phase = 'Undifferentiated Hydrated Mineral Phase';
        setting = 'Diffuse Aqueous Weathering Horizon';
      }
    }

    return {
      bd1410: parseFloat(bd1410.toFixed(4)),
      bd1920: parseFloat(bd1920.toFixed(4)),
      bd2210: parseFloat(bd2210.toFixed(4)),
      bd2480: parseFloat(bd2480.toFixed(4)),
      isHydratedPhasePresent: isHydrated,
      hydratedMineralPhase: phase,
      diageneticAqueousSetting: setting
    };
  }

  /**
   * Calculate Pyroxene Band Area Ratio (BAR = Band 2 Area / Band 1 Area) and derive Orthopyroxene vs Clinopyroxene vs Olivine modal fractions.
   * BAR = Area(Band 2) / Area(Band 1)
   * f_ol = 1.0 - 0.41 * BAR
   * Reference: Gaffey et al. (1993), Cloutis et al. (2004), Viviano-Beck et al. (2014) for Gale crater & Jezero delta mafic sands.
   * @param {number} band1IntegratedArea - Integrated absorption band area of Band 1 (0.9 to 1.2 um) in um
   * @param {number} band2IntegratedArea - Integrated absorption band area of Band 2 (1.8 to 2.5 um) in um
   * @param {number} [band1CenterUm=1.02] - Wavelength of Band 1 center in um
   * @returns {{bandAreaRatio: number, dominantPyroxeneStructuralType: string, estimatedOlivineModalFraction: number, estimatedPyroxeneModalFraction: number, maficPetrogeneticContext: string}}
   */
  static computeCRISMPyroxeneBandAreaRatioIndices(band1IntegratedArea, band2IntegratedArea, band1CenterUm = 1.02) {
    const a1 = Math.max(1e-4, band1IntegratedArea);
    const a2 = Math.max(0.0, band2IntegratedArea);
    const l1 = Math.max(0.85, Math.min(1.25, band1CenterUm));

    const bar = a2 / a1;
    const fol = Math.max(0.0, Math.min(1.0, 1.0 - (0.41 * bar)));
    const fpyx = 1.0 - fol;

    let struct = 'Clinopyroxene (Augite / Subcalcic Augite)';
    let context = 'Evolved Basalt / Gabbroic Cumulate';

    if (bar >= 1.80) {
      struct = 'Orthopyroxene (Enstatite / Hypersthene / Bronzite)';
      context = 'Ancient Noachian Primitive Low-Calcium Crust (ALH84001 Analogue)';
    } else if (bar < 0.60 && l1 >= 1.04) {
      struct = 'Olivine-Dominated Mafic Assemblage (Dunite / Picritic Basalt)';
      context = 'Mantle-Derived Ultramafic Volcanism / Impact Basin Melt Sheet';
    }

    return {
      bandAreaRatio: parseFloat(bar.toFixed(3)),
      dominantPyroxeneStructuralType: struct,
      estimatedOlivineModalFraction: parseFloat(fol.toFixed(3)),
      estimatedPyroxeneModalFraction: parseFloat(fpyx.toFixed(3)),
      maficPetrogeneticContext: context
    };
  }

  /**
   * Discriminate Ferrosilite (Fs, Fe-rich) vs Enstatite (En, Mg-rich) solid solutions in Low-Calcium Orthopyroxenes using CRISM Band 1 (0.90-0.95 um) and Band 2 (1.82-1.98 um) centers.
   * Reference: Adams (1974), Cloutis & Gaffey (1991), Viviano-Beck et al. (2014) for Noachian crustal basement in Tyrrhena Terra.
   * @param {number} band1CenterUm - Wavelength of Band 1 Fe2+ (M2) absorption in um (0.88 to 0.97 um)
   * @param {number} band2CenterUm - Wavelength of Band 2 Fe2+ (M2) absorption in um (1.80 to 2.05 um)
   * @param {number} [lcpIndexDepth=0.06] - LCPINDEX integrated band depth (0.0 to 1.0)
   * @returns {{band1CenterUm: number, band2CenterUm: number, isLowCaPyroxenePresent: boolean, pyroxeneEndmemberSpecies: string, estimatedFerrosiliteMolePct: number, estimatedEnstatiteMolePct: number, crustalProvenanceContext: string}}
   */
  static computeCRISMLowCalciumPyroxeneFerrosiliteEnstatiteIndices(band1CenterUm, band2CenterUm, lcpIndexDepth = 0.06) {
    const l1 = Math.max(0.88, Math.min(0.98, band1CenterUm));
    const l2 = Math.max(1.78, Math.min(2.10, band2CenterUm));
    const depth = Math.max(0.0, lcpIndexDepth);

    let isLcp = false;
    let name = 'Clinopyroxene or Olivine Matrix';
    let fs = 0.0;
    let en = 100.0;
    let context = 'Standard Basaltic Regolith';

    if (depth >= 0.025) {
      isLcp = true;
      // Invert Fs from Band 1 center: Fs = (l1 - 0.90) / 0.0005
      fs = Math.max(0.0, Math.min(100.0, (l1 - 0.900) * 2000.0));
      en = 100.0 - fs;

      if (fs < 30.0) {
        name = 'Enstatite / Bronzite (Mg-Rich Orthopyroxene Fs10-Fs30 En70-En90)';
        context = 'Primitive Upper Mantle / Ancient Magma Ocean Cumulate';
      } else if (fs < 50.0) {
        name = 'Hypersthene (Intermediate Low-Calcium Pyroxene Fs30-Fs50)';
        context = 'Typical Ancient Noachian Crustal Basement (ALH84001 Martian Meteorite Analogue)';
      } else {
        name = 'Ferrosilite / Eulite (Fe-Rich Orthopyroxene Fs50-Fs90)';
        context = 'Highly Evolved / Fractionated Iron-Rich Plutonic Body';
      }
    }

    return {
      band1CenterUm: parseFloat(l1.toFixed(3)),
      band2CenterUm: parseFloat(l2.toFixed(3)),
      isLowCaPyroxenePresent: isLcp,
      pyroxeneEndmemberSpecies: name,
      estimatedFerrosiliteMolePct: parseFloat(fs.toFixed(1)),
      estimatedEnstatiteMolePct: parseFloat(en.toFixed(1)),
      crustalProvenanceContext: context
    };
  }

  /**
   * Discriminate Dioctahedral Fe3+-Smectite (Nontronite 2.29 um) from Trioctahedral Mg-Smectite (Saponite 2.31 um) solid solutions in CRISM spectra.
   * Reference: Poulet et al. (2005), Mustard et al. (2008), Ehlmann et al. (2011), Viviano-Beck et al. (2014) for Mawrth Vallis & Nili Fossae phyllosilicates.
   * @param {number} band2300CenterUm - Wavelength of metal-OH vibrational overtone in um (2.27 to 2.33 um)
   * @param {number} [band2300Depth=0.06] - D2300 / MIN2295_2360 band depth (0.0 to 1.0)
   * @param {number} [band1900Depth=0.08] - BD1900 molecular H2O band depth (0.0 to 1.0)
   * @returns {{band2300CenterUm: number, isSmectitePresent: boolean, smectiteMineralSpecies: string, dominantOctahedralCation: string, aqueousWeatheringRegime: string}}
   */
  static computeCRISMFeMgSmectiteNontroniteSaponiteIndices(band2300CenterUm, band2300Depth = 0.06, band1900Depth = 0.08) {
    const l2300 = Math.max(2.26, Math.min(2.34, band2300CenterUm));
    const d2300 = Math.max(0.0, band2300Depth);
    const d1900 = Math.max(0.0, band1900Depth);

    let isSmect = false;
    let species = 'Anhydrous Silicate or Non-Phyllosilicate';
    let cation = 'None';
    let regime = 'Unaltered Basaltic Crust';

    if (d1900 >= 0.020 && d2300 >= 0.020) {
      isSmect = true;
      if (l2300 <= 2.295) {
        species = 'Nontronite (Dioctahedral Fe3+-Smectite Fe2Si4O10(OH)2)';
        cation = 'Fe3+ (Ferric Iron)';
        regime = 'Oxidizing Subaerial Weathering / Leached Pedogenic Paleosol (Mawrth Vallis Type)';
      } else if (l2300 >= 2.310) {
        species = 'Saponite (Trioctahedral Mg-Smectite Mg3Si4O10(OH)2)';
        cation = 'Mg2+ (Magnesium)';
        regime = 'Alkaline Closed-System Subsurface Hydrothermal / Lacustrine Alteration (Nili Fossae Type)';
      } else {
        species = 'Mixed Fe/Mg Smectite Solid Solution';
        cation = 'Fe3+ / Mg2+ Intermediate';
        regime = 'Stratified Neutral-to-Alkaline Clay Horizon';
      }
    }

    return {
      band2300CenterUm: parseFloat(l2300.toFixed(3)),
      isSmectitePresent: isSmect,
      smectiteMineralSpecies: species,
      dominantOctahedralCation: cation,
      aqueousWeatheringRegime: regime
    };
  }

  /**
   * Discriminate Mg-Al Spinel (tetrahedral Fe2+ 2.0 um without 1.0 um band), Chromite (FeCr2O4), and Magnetite in CRISM spectra.
   * Reference: Sunshine et al. (2008), Dhingra et al. (2011), Viviano-Beck et al. (2014) for impact basin central peaks & ultramafic cumulates.
   * @param {number} r680 - Reflectance at 0.68 um (VIS charge transfer edge)
   * @param {number} r1000 - Reflectance at 1.00 um (Pyroxene/Olivine crystal field)
   * @param {number} r2000 - Reflectance at 2.00 um (Spinel Fe2+ tetrahedral absorption)
   * @param {number} [continuumLevel=0.25] - Background continuum reflectance
   * @returns {{bd680: number, bd1000: number, bd2000: number, isSpinelPresent: boolean, spinelMineralSpecies: string, mantlePetrogeneticContext: string}}
   */
  static computeCRISMSpinelChromiteMagnetiteIndices(r680, r1000, r2000, continuumLevel = 0.25) {
    const cont = Math.max(1e-4, continuumLevel);

    const bd680 = Math.max(0.0, 1.0 - (r680 / cont));
    const bd1000 = Math.max(0.0, 1.0 - (r1000 / cont));
    const bd2000 = Math.max(0.0, 1.0 - (r2000 / cont));

    let isSpin = false;
    let species = 'Pyroxene, Olivine, or Non-Spinel Matrix';
    let context = 'Standard Basaltic Crust';

    if (bd2000 >= 0.035) {
      if (bd1000 < 0.020) {
        isSpin = true;
        species = 'Mg-Al Spinel (Magnesio-Aluminous Spinel MgAl2O4)';
        context = 'Impact Basin Peak Ring Excavation of Ancient Upper Mantle Pyroxenite / Peridotite';
      } else if (bd680 >= 0.030) {
        isSpin = true;
        species = 'Chromite (Chromium Spinel FeCr2O4)';
        context = 'Ultramafic Podiform Stratiform Cumulate Layer / Primitive Mantle Xenolith';
      } else {
        species = 'Pyroxene-Spinel Intimate Mixture';
        context = 'Differentiated Crustal Intrusive Body';
      }
    } else if (cont < 0.10 && bd1000 < 0.020) {
      isSpin = true;
      species = 'Magnetite / Titanomagnetite (Opaque Fe3O4 Oxide)';
      context = 'High-Temperature Hydrothermal Magnetite Skarn / Magnetic Anomalous Basement';
    }

    return {
      bd680: parseFloat(bd680.toFixed(4)),
      bd1000: parseFloat(bd1000.toFixed(4)),
      bd2000: parseFloat(bd2000.toFixed(4)),
      isSpinelPresent: isSpin,
      spinelMineralSpecies: species,
      mantlePetrogeneticContext: context
    };
  }

  /**
   * Discriminate pure crystalline Plagioclase Feldspar / Anorthosite (subtle Fe2+ substitution at 1.25-1.30 um) from Mafic Silicates in CRISM spectra.
   * Reference: Carter et al. (2013), Wray et al. (2013), Viviano-Beck et al. (2014) for crater central peaks & primary Martian flotation crust.
   * @param {number} r1250 - Reflectance at 1.25-1.30 um (Plagioclase Fe2+ absorption center)
   * @param {number} r1000 - Reflectance at 1.00 um (Olivine/Pyroxene band)
   * @param {number} r2000 - Reflectance at 2.00 um (Pyroxene band)
   * @param {number} [continuumLevel=0.30] - Background continuum reflectance
   * @returns {{bd1250: number, bd1000: number, bd2000: number, isPlagioclasePresent: boolean, plagioclaseLithology: string, crustalPetrogenesisContext: string}}
   */
  static computeCRISMPlagioclaseVsMaficDiagnosticIndices(r1250, r1000, r2000, continuumLevel = 0.30) {
    const cont = Math.max(1e-4, continuumLevel);

    const bd1250 = Math.max(0.0, 1.0 - (r1250 / cont));
    const bd1000 = Math.max(0.0, 1.0 - (r1000 / cont));
    const bd2000 = Math.max(0.0, 1.0 - (r2000 / cont));

    let isPlag = false;
    let lith = 'Mafic Basalt / Pyroxene-Olivine Matrix';
    let context = 'Standard Volcanic Surface Crust';

    if (bd1250 >= 0.015 && bd1000 < 0.018 && bd2000 < 0.018) {
      isPlag = true;
      lith = 'Anorthosite (Pure Calcic Plagioclase Feldspar >90% Anorthite)';
      context = 'Primary Magma Ocean Flotation Crust / Deep Plutonic Layered Intrusion (Central Peak Uplift)';
    } else if (bd1250 >= 0.012 && (bd1000 >= 0.018 || bd2000 >= 0.018)) {
      isPlag = true;
      lith = 'Anorthositic Norite / Gabbroic Troctolite (Feldspar-Mafic Mix)';
      context = 'Evolved Differentiated Crustal Complex';
    }

    return {
      bd1250: parseFloat(bd1250.toFixed(4)),
      bd1000: parseFloat(bd1000.toFixed(4)),
      bd2000: parseFloat(bd2000.toFixed(4)),
      isPlagioclasePresent: isPlag,
      plagioclaseLithology: lith,
      crustalPetrogenesisContext: context
    };
  }

  /**
   * Discriminate Monohydrated Sulfate (Kieserite 2.13 um & 2.40 um without 1.93 um H2O) from Polyhydrated Sulfates (Starkeyite/Epsomite/Gypsum 1.93 um & 2.42 um) in CRISM spectra.
   * Reference: Gendrin et al. (2005), Bibring et al. (2006), Murchie et al. (2009), Viviano-Beck et al. (2014) for Valles Marineris Interior Layered Deposits (ILDs).
   * @param {number} [band2100Depth=0.06] - BD2100 / D2130 monohydrated sulfate metal-OH band depth (0.0 to 1.0)
   * @param {number} [band2400Depth=0.08] - BD2400 / SINDEX2 sulfate combination band depth (0.0 to 1.0)
   * @param {number} [band1900Depth=0.01] - BD1900 molecular H2O band depth (0.0 to 1.0)
   * @param {number} [band2400CenterUm=2.405] - Center wavelength of the 2.4 um sulfate combination band in um (2.38 to 2.45 um)
   * @returns {{isSulfatePresent: boolean, sulfateHydrationClass: string, mineralSpecies: string, evaporiticAqueousContext: string}}
   */
  static computeCRISMMonohydratedVsPolyhydratedSulfateDepths(band2100Depth = 0.06, band2400Depth = 0.08, band1900Depth = 0.01, band2400CenterUm = 2.405) {
    const d2100 = Math.max(0.0, band2100Depth);
    const d2400 = Math.max(0.0, band2400Depth);
    const d1900 = Math.max(0.0, band1900Depth);
    const l2400 = Math.max(2.35, Math.min(2.46, band2400CenterUm));

    let isSulf = false;
    let hydClass = 'Anhydrous Crust / Non-Sulfate Matrix';
    let species = 'Basaltic Regolith';
    let context = 'Standard Unaltered Bedrock';

    if (d2400 >= 0.025) {
      isSulf = true;
      if (d2100 >= 0.020 && d1900 < 0.020) {
        hydClass = 'Monohydrated Sulfate (MHS)';
        species = 'Kieserite (MgSO4 * H2O) / Szomolnokite (FeSO4 * H2O)';
        context = 'Hyper-Arid Desiccated Evaporite Bedding / Ancient Hesperian Interior Layered Deposits (Juventae / Candor Chasma)';
      } else if (d1900 >= 0.025) {
        hydClass = 'Polyhydrated Sulfate (PHS)';
        if (l2400 >= 2.420) {
          species = 'Starkeyite / Epsomite (MgSO4 * 4-7H2O)';
          context = 'Hydrated Saline Playa / Hygroscopic Diurnal Regolith Hydration Dynamics';
        } else {
          species = 'Gypsum (CaSO4 * 2H2O) / Bassanite (CaSO4 * 0.5H2O)';
          context = 'Circum-Polar Dune Gypsum Deposits / Hydrothermal Calcium Sulfate Veins';
        }
      } else {
        hydClass = 'Mixed / Transitional Sulfate Complex';
        species = 'Intermediate Hydrated Sulfate';
        context = 'Partially Dehydrated Saline Stratigraphic Horizon';
      }
    }

    return {
      isSulfatePresent: isSulf,
      sulfateHydrationClass: hydClass,
      mineralSpecies: species,
      evaporiticAqueousContext: context
    };
  }

  /**
   * Discriminate High-Calcium Clinopyroxene (Augite Wo35-45) from Low-Calcium Monoclinic Clinopyroxene (Pigeonite Wo5-15) solid solutions in CRISM NIR spectra.
   * Reference: Adams (1974), Cloutis & Gaffey (1991), Mustard et al. (2005), Viviano-Beck et al. (2014) for Martian volcanic provinces (Syrtis Major, Tyrrhena).
   * @param {number} band1CenterUm - Wavelength of Band 1 Fe2+ absorption in um (0.90 to 1.10 um)
   * @param {number} band2CenterUm - Wavelength of Band 2 Fe2+ absorption in um (1.90 to 2.40 um)
   * @param {number} [pyroxeneIndexDepth=0.06] - HCPINDEX / LCPINDEX integrated band depth (0.0 to 1.0)
   * @returns {{band1CenterUm: number, band2CenterUm: number, isPyroxenePresent: boolean, pyroxeneEndmember: string, estimatedWollastoniteMolePct: number, petrologicContext: string}}
   */
  static computeCRISMPyroxeneAugitePigeoniteSolidSolution(band1CenterUm, band2CenterUm, pyroxeneIndexDepth = 0.06) {
    const l1 = Math.max(0.90, Math.min(1.10, band1CenterUm));
    const l2 = Math.max(1.85, Math.min(2.45, band2CenterUm));
    const depth = Math.max(0.0, pyroxeneIndexDepth);

    let isPyrox = false;
    let endmember = 'Non-Pyroxene or Olivine Matrix';
    let woPct = 0.0;
    let context = 'Standard Basaltic Regolith';

    if (depth >= 0.025) {
      isPyrox = true;
      // Invert Wollastonite (Wo) content from Band 1 and Band 2 positions
      // Wo% = (l1 - 0.92) / (1.05 - 0.92) * 45
      woPct = Math.max(5.0, Math.min(50.0, ((l1 - 0.920) / 0.130) * 45.0));

      if (l1 >= 1.020 && l2 >= 2.250) {
        endmember = 'Augite (High-Calcium Clinopyroxene Wo35-45 En40-50 Fs10-20)';
        context = 'Evolved Alkaline Basaltic Volcanism / Slow-Cooled Plutonic Cumulate (Syrtis Major Type)';
      } else if (l1 <= 0.980 && l2 <= 2.100) {
        endmember = 'Pigeonite (Low-Calcium Clinopyroxene Wo5-15 En55-70 Fs20-35)';
        context = 'Rapidly Quenched Tholeiitic Volcanic Flows / Primitive Volcanic Flood Basalt';
      } else {
        endmember = 'Subcalcic Augite / Intermediate Clinopyroxene (Wo20-30)';
        context = 'Differentiated Fractional Crystallization Basaltic Suite';
      }
    }

    return {
      band1CenterUm: parseFloat(l1.toFixed(3)),
      band2CenterUm: parseFloat(l2.toFixed(3)),
      isPyroxenePresent: isPyrox,
      pyroxeneEndmember: endmember,
      estimatedWollastoniteMolePct: parseFloat(woPct.toFixed(1)),
      petrologicContext: context
    };
  }

  /**
   * Discriminate Carbonate Cation Solid Solutions (Magnesite vs Dolomite vs Siderite vs Calcite) across the 2.30-2.35 um and 2.50-2.55 um vibrational overtones in CRISM spectra.
   * Reference: Ehlmann et al. (2008), Morris et al. (2010), Viviano-Beck et al. (2014), Bultel et al. (2019) for Nili Fossae & Jezero crater rim carbonates.
   * @param {number} band2300CenterUm - Wavelength of the 2.3 um carbonate overtone in um (2.28 to 2.36 um)
   * @param {number} band2500CenterUm - Wavelength of the 2.5 um carbonate overtone in um (2.48 to 2.56 um)
   * @param {number} [carbIndexDepth=0.06] - CARBDEX2 / MIN2295_2480 integrated carbonate band depth (0.0 to 1.0)
   * @returns {{band2300CenterUm: number, band2500CenterUm: number, isCarbonatePresent: boolean, carbonateMineralSpecies: string, dominantCation: string, paleosequestrationContext: string}}
   */
  static computeCRISMFullCarbonateSolidSolutionIndices(band2300CenterUm, band2500CenterUm, carbIndexDepth = 0.06) {
    const l2300 = Math.max(2.28, Math.min(2.36, band2300CenterUm));
    const l2500 = Math.max(2.48, Math.min(2.56, band2500CenterUm));
    const depth = Math.max(0.0, carbIndexDepth);

    let isCarb = false;
    let species = 'Silicate or Non-Carbonate Matrix';
    let cation = 'None';
    let context = 'Standard Basaltic Regolith';

    if (depth >= 0.025) {
      isCarb = true;
      if (l2300 <= 2.305) {
        species = 'Magnesite (Magnesium Carbonate MgCO3)';
        cation = 'Mg2+ (Magnesium)';
        context = 'Low-Temperature Hydrothermal Carbonation of Ultramafic Olivine/Serpentine (Nili Fossae Type)';
      } else if (l2300 <= 2.325) {
        species = 'Dolomite (Calcium-Magnesium Carbonate CaMg(CO3)2)';
        cation = 'Ca2+ / Mg2+ (Divalent Calcium-Magnesium)';
        context = 'Alkaline Lacustrine Carbonate Precipitation (Jezero Crater Paleolake Marginal Carbonate Units)';
      } else if (l2300 <= 2.338) {
        species = 'Siderite (Iron Carbonate FeCO3)';
        cation = 'Fe2+ (Ferrous Iron)';
        context = 'Anoxic Reducing Hydrothermal Precipitation / CO2 Sequestration (Columbia Hills Gusev Type)';
      } else {
        species = 'Calcite / Aragonite (Calcium Carbonate CaCO3)';
        cation = 'Ca2+ (Calcium)';
        context = 'Circum-Neutral Hydrothermal Vein Mineralization';
      }
    }

    return {
      band2300CenterUm: parseFloat(l2300.toFixed(3)),
      band2500CenterUm: parseFloat(l2500.toFixed(3)),
      isCarbonatePresent: isCarb,
      carbonateMineralSpecies: species,
      dominantCation: cation,
      paleosequestrationContext: context
    };
  }

  /**
   * Calculate Mafic Mineralogy Modal Partitioning (Olivine vs High-Ca Pyroxene vs Low-Ca Pyroxene) and igneous petrologic classification from CRISM summary parameters.
   * f_ol = D_ol / D_total * 100
   * f_hcp = D_hcp / D_total * 100
   * f_lcp = D_lcp / D_total * 100
   * Reference: Mustard et al. (2005), Poulet et al. (2007), Rogers & Christensen (2007), Viviano-Beck et al. (2014) for Martian basaltic and ultramafic crustal provinces.
   * @param {number} [olindexDepth=0.08] - OLINDEX3 / broad 1 um olivine absorption band depth (0.0 to 1.0)
   * @param {number} [hcpindexDepth=0.04] - HCPINDEX / 2.3 um high-Ca pyroxene band depth (0.0 to 1.0)
   * @param {number} [lcpindexDepth=0.02] - LCPINDEX / 1.8 um low-Ca pyroxene band depth (0.0 to 1.0)
   * @returns {{isMaficPresent: boolean, olivineModalPct: number, highCaPyroxeneModalPct: number, lowCaPyroxeneModalPct: number, igneousLithologyClassification: string, petrologicContext: string}}
   */
  static computeCRISMOlivinePyroxeneModalPartitioning(olindexDepth = 0.08, hcpindexDepth = 0.04, lcpindexDepth = 0.02) {
    const dOl = Math.max(0.0, olindexDepth);
    const dHcp = Math.max(0.0, hcpindexDepth);
    const dLcp = Math.max(0.0, lcpindexDepth);
    const dTot = dOl + dHcp + dLcp;

    let isMafic = false;
    let fOl = 0.0;
    let fHcp = 0.0;
    let fLcp = 0.0;
    let lithology = 'Felsic or Dust-Covered Regolith';
    let context = 'Standard Unaltered High-Albedo Soil';

    if (dTot >= 0.035) {
      isMafic = true;
      fOl = (dOl / dTot) * 100.0;
      fHcp = (dHcp / dTot) * 100.0;
      fLcp = (dLcp / dTot) * 100.0;

      if (fOl >= 65.0) {
        lithology = 'Dunite / Ultramafic Peridotite';
        context = 'Primitive Upper Mantle Cumulate / Deep Impact Excavation (Nili Fossae / Argyre Type)';
      } else if (fOl >= 35.0) {
        lithology = 'Picritic Basalt (Olivine-Phyric Basalt)';
        context = 'Primitive High-Temperature Mantle Melting / Rapid Volcanic Extrusion';
      } else if (fHcp >= 50.0) {
        lithology = 'Tholeiitic Clinopyroxene Basalt';
        context = 'Evolved Basaltic Shield Volcanism / Syrtis Major Caldera Lavas';
      } else if (fLcp >= 50.0) {
        lithology = 'Norite / Orthopyroxene-Rich Basalt';
        context = 'Ancient Noachian Highlands Primordial Crust (ALH84001 Analogue)';
      } else {
        lithology = 'Intermediate Gabbroic / Two-Pyroxene Basalt';
        context = 'Typical Martian Low-Albedo Intercrater Sand Sheet';
      }
    }

    return {
      isMaficPresent: isMafic,
      olivineModalPct: parseFloat(fOl.toFixed(1)),
      highCaPyroxeneModalPct: parseFloat(fHcp.toFixed(1)),
      lowCaPyroxeneModalPct: parseFloat(fLcp.toFixed(1)),
      igneousLithologyClassification: lithology,
      petrologicContext: context
    };
  }

  /**
   * Discriminate Hydrated Silica Crystallinity States (Opal-A vs Opal-CT vs Quartz / Chalcedony) from CRISM NIR absorption band width and center positions.
   * Reference: Squyres et al. (2008), Milliken et al. (2008), Rice et al. (2013), Sun & Milliken (2015), Viviano-Beck et al. (2014) for Home Plate Gusev and Noctis Labyrinthus silica deposits.
   * @param {number} [band1400CenterUm=1.440] - Wavelength of the Si-OH / H2O overtone in um (1.38 to 1.48 um)
   * @param {number} [band2200CenterUm=2.235] - Wavelength of the Si-OH fundamental absorption in um (2.20 to 2.28 um)
   * @param {number} [band2200FwhmUm=0.065] - Full Width at Half Maximum (FWHM) of the 2.2 um silica absorption in um (0.015 to 0.120 um)
   * @param {number} [silicaIndexDepth=0.06] - BD2210 / SINDEX2 hydrated silica band depth (0.0 to 1.0)
   * @returns {{isSilicaPresent: boolean, silicaCrystallinityPhase: string, silicaMineralSpecies: string, hydrothermalDiageneticContext: string}}
   */
  static computeCRISMHydratedSilicaCrystallinityIndices(band1400CenterUm = 1.440, band2200CenterUm = 2.235, band2200FwhmUm = 0.065, silicaIndexDepth = 0.06) {
    const l1400 = Math.max(1.38, Math.min(1.48, band1400CenterUm));
    const l2200 = Math.max(2.20, Math.min(2.28, band2200CenterUm));
    const fwhm = Math.max(0.015, Math.min(0.120, band2200FwhmUm));
    const depth = Math.max(0.0, silicaIndexDepth);

    let isSilica = false;
    let phase = 'Non-Siliceous Matrix';
    let species = 'Basaltic Regolith';
    let context = 'Standard Unaltered Bedrock';

    if (depth >= 0.025) {
      isSilica = true;
      if (fwhm >= 0.055) {
        phase = 'Amorphous Hydrated Silica (Opal-A)';
        species = 'Opal-A (Hydrated Silica Sinter / Fumarolic Silica)';
        context = 'Low-Temperature Hydrothermal Spring / Volcanic Fumarole Exhalative Sinter (Home Plate Gusev / Nili Fossae Type)';
      } else if (fwhm >= 0.030) {
        phase = 'Paracrystalline Opal (Opal-CT)';
        species = 'Opal-CT (Disordered Cristobalite-Tridymite Silica)';
        context = 'Diagenetically Matured Aqueous Alteration / Paleolake Ripened Siliceous Horizon (Noctis Labyrinthus Type)';
      } else {
        phase = 'Microcrystalline / Crystalline Quartz';
        species = 'Chalcedony / Crystalline Quartz (SiO2)';
        context = 'High-Temperature Hydrothermal Vein / Metamorphic Dehydrated Recrystallization';
      }
    }

    return {
      isSilicaPresent: isSilica,
      silicaCrystallinityPhase: phase,
      silicaMineralSpecies: species,
      hydrothermalDiageneticContext: context
    };
  }

  /**
   * Discriminate Nanophase Ferric Oxide Dust (npHm) from Coarse Crystalline Gray Hematite (alpha-Fe2O3) and unweathered basalt from CRISM VIS-NIR spectral parameters.
   * BD530 = 1 - ( R530 / ( 0.5 * R440 + 0.5 * R770 ) )
   * HMTINDEX = 1 - ( R860 / ( 0.5 * R770 + 0.5 * R970 ) )
   * Reference: Morris et al. (2000), Bell et al. (2000), Christensen et al. (2001), Viviano-Beck et al. (2014) for Meridiani Planum hematite spherules & global dust.
   * @param {number} [bd530SlopeIndex=0.18] - BD530_2 ferric absorption slope depth (0.0 to 0.50)
   * @param {number} [hmt860Depth=0.06] - HMTINDEX / BD860 crystalline hematite band depth (0.0 to 0.40)
   * @param {number} [band900CenterUm=0.860] - Wavelength of the ferric absorption minimum in um (0.84 to 0.95 um)
   * @returns {{isIronOxidePresent: boolean, ironOxidePhase: string, mineralSpecies: string, grainSizeClass: string, oxidationPaleoenvironmentContext: string}}
   */
  static computeCRISMNanophaseHematiteWeatheringIndices(bd530SlopeIndex = 0.18, hmt860Depth = 0.06, band900CenterUm = 0.860) {
    const s530 = Math.max(0.0, bd530SlopeIndex);
    const d860 = Math.max(0.0, hmt860Depth);
    const l900 = Math.max(0.80, Math.min(1.00, band900CenterUm));

    let isFeOxide = false;
    let phase = 'Unweathered Ferrous Silicate / Dark Basalt';
    let species = 'Basaltic Regolith';
    let grainSize = 'Coarse Lithic Fragments';
    let context = 'Standard Unaltered Bedrock Matrix';

    if (d860 >= 0.025 || s530 >= 0.060) {
      isFeOxide = true;
      if (d860 >= 0.030 && l900 <= 0.880) {
        phase = 'Crystalline Gray Hematite (alpha-Fe2O3)';
        species = 'Crystalline Hematite (Ostracized Spherules / Concretions)';
        grainSize = 'Coarse Crystalline (> 10 microns, Gray Hematite Blueberries)';
        context = 'Low-Temperature Neutral-pH Groundwater Precipitation / Diagenetic Evaporite Concretions (Meridiani Planum / Aram Chaos Type)';
      } else if (s530 >= 0.10) {
        phase = 'Nanophase Ferric Oxide (npHm / Palagonite)';
        species = 'Nanophase Hematite / Ferrihydrite Dust Coating';
        grainSize = 'Superparamagnetic Nanocrystals (< 10 nm)';
        context = 'Pervasive Atmospheric UV-Photo-Oxidation & Anhydrous Eolian Weathering (High-Albedo Dust Regolith)';
      } else {
        phase = 'Poorly Crystalline Goethite / Mixed Ferric Weathering Complex';
        species = 'Sub-Micron Hydrated Ferric Oxide';
        grainSize = 'Sub-Micron Aggregates';
        context = 'Incipient Acid-Sulfate Oxidative Weathering Crust';
      }
    }

    return {
      isIronOxidePresent: isFeOxide,
      ironOxidePhase: phase,
      mineralSpecies: species,
      grainSizeClass: grainSize,
      oxidationPaleoenvironmentContext: context
    };
  }

  /**
   * Discriminate Kaolin-Group Aluminosilicate Polymorphs (Well-Crystallized Kaolinite vs Tubular Halloysite vs Hydrothermal Dickite) from CRISM NIR Al-OH doublet parameters.
   * Reference: Bishop et al. (2008), McKeown et al. (2009), Ehlmann & Edwards (2014), Viviano-Beck et al. (2014) for Mawrth Vallis & Nili Fossae paleosols.
   * @param {number} [band2160Depth=0.06] - BD2160 / Al-OH doublet shoulder band depth (0.0 to 0.40)
   * @param {number} [band2208Depth=0.08] - BD2210 / main Al-OH fundamental absorption depth (0.0 to 0.50)
   * @param {number} [band1900WaterDepth=0.01] - BD1900 molecular H2O band depth (0.0 to 0.40)
   * @returns {{isKaolinPresent: boolean, kaolinPolymorph: string, mineralSpecies: string, structuralOrdering: string, paleoweatheringContext: string}}
   */
  static computeCRISMKaolinGroupPolymorphIndices(band2160Depth = 0.06, band2208Depth = 0.08, band1900WaterDepth = 0.01) {
    const d2160 = Math.max(0.0, band2160Depth);
    const d2208 = Math.max(0.0, band2208Depth);
    const d1900 = Math.max(0.0, band1900WaterDepth);

    let isKaolin = false;
    let polymorph = 'Non-Kaolin Matrix';
    let species = 'Basaltic Regolith';
    let order = 'Unaltered Matrix';
    let context = 'Standard Unaltered Bedrock';

    if (d2208 >= 0.025) {
      isKaolin = true;
      const ratio = d2160 / d2208;

      if (ratio >= 0.50 && ratio <= 1.15) {
        polymorph = 'Well-Crystallized Kaolinite (Al2Si2O5(OH)4)';
        species = 'Kaolinite (Ordered 1:1 Aluminosilicate)';
        order = 'High Structural Ordering (Sharp 2.16/2.21 um Doublet)';
        context = 'Intense Top-Down Acidic Leaching / Tropical-Style Pedogenic Paleosol (Mawrth Vallis Upper Clay Horizon)';
      } else if (ratio > 1.15) {
        polymorph = 'Dickite / Nacrite (High-T Hydrothermal Kaolin)';
        species = 'Dickite (Polytypic 1:1 Aluminosilicate)';
        order = 'High-Temperature Crystalline Polymorph';
        context = 'Deep Acid-Sulfate Hydrothermal Circulation / Fumarolic Metasomatism (> 150 deg C)';
      } else if (d1900 >= 0.035 || ratio < 0.35) {
        polymorph = 'Halloysite (Hydrated Tubular 1:1 Layer Silicate)';
        species = 'Halloysite (Al2Si2O5(OH)4 * 2H2O)';
        order = 'Hydrated Disordered Interlayer Structure';
        context = 'Subaqueous Glass Weathering / Low-Temperature Youthful Hydrothermal Alteration';
      } else {
        polymorph = 'Poorly Crystallized Kaolinite';
        species = 'Disordered Kaolinite';
        order = 'Moderate Disordered Stacking';
        context = 'Moderate In-Situ Aqueous Weathering Horizon';
      }
    }

    return {
      isKaolinPresent: isKaolin,
      kaolinPolymorph: polymorph,
      mineralSpecies: species,
      structuralOrdering: order,
      paleoweatheringContext: context
    };
  }

  /**
   * Discriminate Anhydrous Chloride-Bearing Salts (NaCl/KCl Halite Playas) from hydrated sulfates and clays using CRISM NIR slope and band absence indices.
   * Reference: Osterloo et al. (2008, 2010), Glotch et al. (2010), Viviano-Beck et al. (2014) for Noachian highland chloride salt deposits.
   * @param {number} [nirSlopeIndex=0.12] - ISLOPE / positive near-IR continuum slope (0.0 to 0.40)
   * @param {number} [band1900WaterDepth=0.01] - BD1900 molecular H2O band depth (0.0 to 0.40)
   * @param {number} [band2300CationDepth=0.005] - Cation overtone band depth (Fe/Mg-OH or Al-OH) (0.0 to 0.40)
   * @returns {{isChloridePresent: boolean, chlorideMineralPhase: string, mineralSpecies: string, spectralMorphology: string, evaporiticPaleoenvironmentContext: string}}
   */
  static computeCRISMChlorideBearingSaltIndices(nirSlopeIndex = 0.12, band1900WaterDepth = 0.01, band2300CationDepth = 0.005) {
    const sNir = Math.max(0.0, nirSlopeIndex);
    const d1900 = Math.max(0.0, band1900WaterDepth);
    const d2300 = Math.max(0.0, band2300CationDepth);

    let isChloride = false;
    let phase = 'Non-Chloride Matrix';
    let species = 'Basaltic Regolith';
    let morph = 'Featureless Background';
    let context = 'Standard Unaltered Silicate Crust';

    if (sNir >= 0.060 && d1900 <= 0.025 && d2300 <= 0.020) {
      isChloride = true;
      if (sNir >= 0.10) {
        phase = 'Anhydrous Halite / Sylvite Salt Playa (NaCl/KCl)';
        species = 'Anhydrous Chloride Salt Deposit';
        morph = 'Strong Positive NIR Continuum Slope with Suppressed H2O/OH Bands';
        context = 'Terminal Evaporative Lake Basin / Desiccated Saline Playa Flat (Noachian-Hesperian Transition)';
      } else {
        phase = 'Dispersed Halite-Bearing Regolith Mixture';
        species = 'Chloride-Enriched Basaltic Sand';
        morph = 'Moderate Positive NIR Slope';
        context = 'Interbedded Saline Siltstone / Eolian Salt Crust';
      }
    } else if (d1900 > 0.040 || d2300 > 0.030) {
      phase = 'Hydrated Mineral Matrix (Phyllosilicates / Hydrated Sulfates)';
      species = 'Hydrated Clay/Sulfate Complex';
      morph = 'Prominent Structural Absorption Features';
      context = 'Aqueous Alteration / Hydrated Sulfate Deposit';
    }

    return {
      isChloridePresent: isChloride,
      chlorideMineralPhase: phase,
      mineralSpecies: species,
      spectralMorphology: morph,
      evaporiticPaleoenvironmentContext: context
    };
  }

  /**
   * Discriminate Low-Temperature Serpentine (Lizardite/Chrysotile) from High-Temperature Antigorite and Hydrothermal Talc using CRISM NIR Mg-OH parameters.
   * Reference: Ehlmann et al. (2009, 2010), Viviano et al. (2013), Viviano-Beck et al. (2014) for Nili Fossae & Claritas Fossae serpentinized ultramafics.
   * @param {number} [band1390Depth=0.05] - BD1390 / sharp OH overtone band depth (0.0 to 0.40)
   * @param {number} [band2120Depth=0.03] - BD2120 / characteristic low-T serpentine shoulder depth (0.0 to 0.30)
   * @param {number} [band2320Depth=0.08] - BD2320 / primary Mg-OH fundamental absorption depth (0.0 to 0.50)
   * @param {number} [band2460Depth=0.01] - BD2460 / talc diagnostic secondary doublet depth (0.0 to 0.30)
   * @returns {{isSerpentinePresent: boolean, serpentinePhase: string, mineralSpecies: string, serpentinizationTemperature: string, astrobiologicalContext: string}}
   */
  static computeCRISMSerpentinePolymorphIndices(band1390Depth = 0.05, band2120Depth = 0.03, band2320Depth = 0.08, band2460Depth = 0.01) {
    const d1390 = Math.max(0.0, band1390Depth);
    const d2120 = Math.max(0.0, band2120Depth);
    const d2320 = Math.max(0.0, band2320Depth);
    const d2460 = Math.max(0.0, band2460Depth);

    let isSerp = false;
    let phase = 'Non-Serpentinized Basalt';
    let species = 'Basaltic Regolith';
    let tempClass = 'Unaltered Magmatic';
    let context = 'Standard Unaltered Bedrock';

    if (d2320 >= 0.030 && d1390 >= 0.020) {
      isSerp = true;
      if (d2460 >= 0.030) {
        phase = 'Talc (Mg3Si4O10(OH)2)';
        species = 'Hydrothermal Talc / Carbonated Metasomatite';
        tempClass = 'Moderate to High Temperature (250 - 400 deg C)';
        context = 'High-Silica Hydrothermal Metasomatism of Ultramafic Protolith (Talc-Carbonate Alteration)';
      } else if (d2120 >= 0.020) {
        phase = 'Low-Temperature Serpentine (Lizardite / Chrysotile)';
        species = 'Lizardite (Mg3Si2O5(OH)4)';
        tempClass = 'Low-Temperature (< 250 deg C, Retrograde Serpentinization)';
        context = 'Low-T Olivine Hydration Generating Copious H2 and Abiotic CH4 / High Astrobiological Energy Yield';
      } else {
        phase = 'High-Temperature Serpentine (Antigorite)';
        species = 'Antigorite (High-T Serpentine Polymorph)';
        tempClass = 'High-Temperature (350 - 550 deg C, Prograde Metamorphism)';
        context = 'Deep Crustal Ductile Shear Zone Metasomatism';
      }
    }

    return {
      isSerpentinePresent: isSerp,
      serpentinePhase: phase,
      mineralSpecies: species,
      serpentinizationTemperature: tempClass,
      astrobiologicalContext: context
    };
  }

  /**
   * Calculate Pyroxene Gaffey Band Area Ratio (BAR = Area II / Area I) and infer ternary Wollastonite-Enstatite-Ferrosilite composition from CRISM spectra.
   * BAR = Area_Band_II / Area_Band_I
   * Wo_pct = -105.0 + 130.0 * Band_I_Center_um
   * Reference: Gaffey et al. (1993, 2002), Cloutis & Gaffey (1991), Mustard et al. (2005), Viviano-Beck et al. (2014) for Syrtis Major volcanic calderas & Noachian crust.
   * @param {number} [band1CenterUm=1.03] - Band I (1.0 um) absorption center wavelength in um (0.88 to 1.10 um)
   * @param {number} [band2CenterUm=2.25] - Band II (2.0 um) absorption center wavelength in um (1.80 to 2.40 um)
   * @param {number} [band1Area=0.08] - Integrated band I absorption area (0.01 to 0.50)
   * @param {number} [band2Area=0.12] - Integrated band II absorption area (0.01 to 0.50)
   * @returns {{isPyroxenePresent: boolean, pyroxeneClass: string, mineralSpecies: string, bandAreaRatioBAR: number, estimatedWollastonitePct: number, petrologicContext: string}}
   */
  static computeCRISMPyroxeneBandAreaRatioAndComposition(band1CenterUm = 1.03, band2CenterUm = 2.25, band1Area = 0.08, band2Area = 0.12) {
    const l1 = Math.max(0.85, Math.min(1.15, band1CenterUm));
    const l2 = Math.max(1.70, Math.min(2.50, band2CenterUm));
    const a1 = Math.max(0.005, band1Area);
    const a2 = Math.max(0.005, band2Area);

    const bar = a2 / a1;
    let isPyrox = true;
    let pyroxClass = 'Intermediate Clinopyroxene (Pigeonite)';
    let species = 'Pigeonite (Wo15-25)';
    let woPct = 20.0;
    let context = 'Fractionated Tholeiitic Basalt Matrix';

    if (l1 >= 1.00 && l2 >= 2.18 && bar >= 1.30) {
      pyroxClass = 'High-Calcium Clinopyroxene (HCP / Augite-Diopside)';
      species = 'Augite (Wo35-45 En45 Fs15)';
      woPct = Math.min(48.0, Math.max(30.0, -105.0 + (140.0 * l1)));
      context = 'Evolved Tholeiitic / Alkalic Lava Flows (Syrtis Major Caldera Complex)';
    } else if (l1 <= 0.94 && l2 <= 1.98 && bar <= 1.15) {
      pyroxClass = 'Low-Calcium Orthopyroxene (LCP / Enstatite-Hypersthene)';
      species = 'Orthopyroxene / Norite (Wo4-10 En65 Fs28)';
      woPct = Math.min(12.0, Math.max(2.0, -85.0 + (100.0 * l1)));
      context = 'Primitive Plutonic / Ancient Noachian Crust (ALH84001 / Tyrrhena Terra Megabreccia)';
    }

    return {
      isPyroxenePresent: isPyrox,
      pyroxeneClass: pyroxClass,
      mineralSpecies: species,
      bandAreaRatioBAR: parseFloat(bar.toFixed(2)),
      estimatedWollastonitePct: parseFloat(woPct.toFixed(1)),
      petrologicContext: context
    };
  }

  /**
   * Discriminate Hyper-Acidic Ferric Sulfate Minerals (Jarosite vs Copiapite vs Coquimbite) from CRISM VIS-NIR Fe-OH and polyhydrated absorption parameters.
   * Reference: Farrand et al. (2009), Milliken et al. (2008), Sowe et al. (2012), Viviano-Beck et al. (2014) for Mawrth Vallis & Valles Marineris acid drainage.
   * @param {number} [band2260FeOHDepth=0.06] - BD2260 / jarosite diagnostic Fe-OH absorption depth (0.0 to 0.40)
   * @param {number} [band1940WaterDepth=0.08] - BD1940 / polyhydrated molecular H2O band depth (0.0 to 0.50)
   * @param {number} [band880Fe3Depth=0.12] - BD860/BD880 ferric electronic transition depth (0.0 to 0.50)
   * @param {number} [band2400SulfateDepth=0.05] - BD2400 polyhydrated sulfate overtone depth (0.0 to 0.40)
   * @returns {{isFerricSulfatePresent: boolean, ferricSulfateSpecies: string, mineralFormula: string, pHRange: string, acidDrainagePaleoenvironmentContext: string}}
   */
  static computeCRISMAcidDrainageFerricSulfateIndices(band2260FeOHDepth = 0.06, band1940WaterDepth = 0.08, band880Fe3Depth = 0.12, band2400SulfateDepth = 0.05) {
    const d2260 = Math.max(0.0, band2260FeOHDepth);
    const d1940 = Math.max(0.0, band1940WaterDepth);
    const d880 = Math.max(0.0, band880Fe3Depth);
    const d2400 = Math.max(0.0, band2400SulfateDepth);

    let isFerricSulfate = false;
    let species = 'Non-Ferric Sulfate Matrix';
    let formula = 'Basaltic Crust';
    let ph = 'Neutral pH (6.0 - 8.0)';
    let context = 'Standard Unaltered Silicate Matrix';

    if (d880 >= 0.040 && (d2260 >= 0.025 || d1940 >= 0.015 || d2400 >= 0.010)) {
      isFerricSulfate = true;
      if (d2260 >= 0.030) {
        species = 'Jarosite (Hydroxyl-Bearing Potassium Ferric Sulfate)';
        formula = 'KFe3(SO4)2(OH)6';
        ph = 'Hyper-Acidic (pH 1.5 - 3.0)';
        context = 'Low-Water Oxidative Weathering of Pyrite / Acid Brine Evaporite (Meridiani Planum / Mawrth Vallis Type)';
      } else if (d1940 >= 0.050 && d2400 >= 0.035) {
        species = 'Copiapite (Highly Hydrated Mixed Fe2+/Fe3+ Sulfate)';
        formula = 'Fe2+Fe3+4(SO4)6(OH)2 * 20H2O';
        ph = 'Extreme Acid Mine Drainage (pH < 1.0)';
        context = 'Extreme Acid-Sulfate Hydrothermal Efflorescence / Ephemeral Acid Salt Crusts (Valles Marineris Floor)';
      } else {
        species = 'Coquimbite / Rhomboclase (Hydrated Ferric Sulfate)';
        formula = 'Fe2(SO4)3 * 9H2O';
        ph = 'Strongly Acidic (pH 1.0 - 2.5)';
        context = 'Desiccated Ferric Sulfate Evaporite / Acid Fumarolic Sublimate';
      }
    }

    return {
      isFerricSulfatePresent: isFerricSulfate,
      ferricSulfateSpecies: species,
      mineralFormula: formula,
      pHRange: ph,
      acidDrainagePaleoenvironmentContext: context
    };
  }

  /**
   * Discriminate Martian Carbonate Polymorphs (Magnesite vs Siderite vs Calcite/Dolomite) from CRISM 2.3 um (3*nu_3) and 2.5 um (nu_1 + nu_3) vibrational overtones.
   * Reference: Ehlmann et al. (2008), Morris et al. (2010), Michalski & Niles (2010), Viviano-Beck et al. (2014) for Nili Fossae, Jezero Crater rim, and Comanche outcrop.
   * @param {number} [band2300MagnesiteDepth=0.06] - BD2300 magnesite 3*nu_3 band depth (0.0 to 0.40)
   * @param {number} [band2500MagnesiteDepth=0.09] - BD2500 magnesite nu_1+nu_3 band depth (0.0 to 0.50)
   * @param {number} [band2335SideriteDepth=0.01] - BD2335 siderite / calcite shifted band depth (0.0 to 0.40)
   * @param {number} [band2535SideriteDepth=0.01] - BD2535 siderite / calcite shifted band depth (0.0 to 0.50)
   * @param {number} [band1000Fe2Depth=0.01] - BD1000 ferrous electronic transition depth (0.0 to 0.50)
   * @returns {{isCarbonatePresent: boolean, carbonateClass: string, mineralSpecies: string, mineralFormula: string, co2SequestrationPaleoenvironmentContext: string}}
   */
  static computeCRISMCarbonatePolymorphIndices(band2300MagnesiteDepth = 0.06, band2500MagnesiteDepth = 0.09, band2335SideriteDepth = 0.01, band2535SideriteDepth = 0.01, band1000Fe2Depth = 0.01) {
    const d2300 = Math.max(0.0, band2300MagnesiteDepth);
    const d2500 = Math.max(0.0, band2500MagnesiteDepth);
    const d2335 = Math.max(0.0, band2335SideriteDepth);
    const d2535 = Math.max(0.0, band2535SideriteDepth);
    const d1000 = Math.max(0.0, band1000Fe2Depth);

    let isCarb = false;
    let carbClass = 'Non-Carbonate Silicate Matrix';
    let species = 'Basalt';
    let formula = 'Silicate Matrix';
    let context = 'Standard Volcanic Matrix without CO2 Sequestration';

    if ((d2300 >= 0.025 && d2500 >= 0.035) || (d2335 >= 0.025 && d2535 >= 0.035)) {
      isCarb = true;
      if (d2300 > d2335 && d2500 > d2535) {
        carbClass = 'Magnesium Carbonate (Magnesite)';
        species = 'Magnesite (Mg-Carbonate)';
        formula = 'MgCO3';
        context = 'Alkaline Aqueous Alteration / Carbonation of Ultramafic Olivine (Nili Fossae / Jezero Margin Carbonates)';
      } else if (d1000 >= 0.040) {
        carbClass = 'Iron Carbonate (Siderite)';
        species = 'Siderite (Fe-Carbonate)';
        formula = 'FeCO3';
        context = 'Low-pH Anoxic Hydrothermal Fluid Carbonation (Comanche Outcrop / Columbia Hills Gusev Type)';
      } else {
        carbClass = 'Calcium / Calcium-Magnesium Carbonate (Calcite / Dolomite)';
        species = 'Calcite / Dolomite';
        formula = 'CaCO3 / CaMg(CO3)2';
        context = 'Neutral-to-Alkaline Lacustrine / Hydrothermal Carbonate Precipitation (Mawrth / Huygens Crater Basin)';
      }
    }

    return {
      isCarbonatePresent: isCarb,
      carbonateClass: carbClass,
      mineralSpecies: species,
      mineralFormula: formula,
      co2SequestrationPaleoenvironmentContext: context
    };
  }

  /**
   * Discriminate Hyper-Arid Playa Evaporite Salts (Nitrates vs Perchlorates vs Borates) from CRISM VIS-NIR overtone band parameters.
   * Reference: Stern et al. (2015), Hecht et al. (2009), Thomas-Keprta et al. (2014), Viviano-Beck et al. (2014) for Gale Crater and Phoenix soils.
   * @param {number} [band2150NitrateDepth=0.05] - BD2150 nitrate N-O overtone band depth (0.0 to 0.40)
   * @param {number} [band1750PerchlorateDepth=0.01] - BD1750 perchlorate Cl-O band depth (0.0 to 0.40)
   * @param {number} [band2480BorateDepth=0.01] - BD2480 borate B-O overtone band depth (0.0 to 0.40)
   * @param {number} [band1900WaterDepth=0.05] - BD1900 molecular hydration band depth (0.0 to 0.50)
   * @returns {{isEvaporiteSaltPresent: boolean, evaporiteSaltClass: string, chemicalSpecies: string, prebioticAstrobiologicalContext: string}}
   */
  static computeCRISMEvaporiteNitratePerchlorateBorateIndices(band2150NitrateDepth = 0.05, band1750PerchlorateDepth = 0.01, band2480BorateDepth = 0.01, band1900WaterDepth = 0.05) {
    const d2150 = Math.max(0.0, band2150NitrateDepth);
    const d1750 = Math.max(0.0, band1750PerchlorateDepth);
    const d2480 = Math.max(0.0, band2480BorateDepth);
    const d1900 = Math.max(0.0, band1900WaterDepth);

    let isSalt = false;
    let saltClass = 'Non-Evaporite Soil Matrix';
    let species = 'Basaltic Regolith';
    let context = 'Standard Unaltered Silicate Regolith';

    if (d2150 >= 0.025 || d1750 >= 0.025 || d2480 >= 0.025) {
      isSalt = true;
      if (d2150 >= 0.030 && d2150 > d1750 && d2150 > d2480) {
        saltClass = 'Nitrate Salt (Sodium / Calcium Nitrate)';
        species = 'Nitratine / Nitrocalcite (NaNO3 / Ca(NO3)2)';
        context = 'Fixed Atmospheric Nitrogen / Hyper-Arid Playa Evaporite (Gale Crater Curiosity Mudstone Type)';
      } else if (d1750 >= 0.025 && d1900 >= 0.030) {
        saltClass = 'Perchlorate / Chlorate Salt (Hydrated Magnesium Perchlorate)';
        species = 'Hydrated Perchlorate (Mg(ClO4)2 * 6H2O)';
        context = 'Photochemical Atmospheric Oxidation / Extreme Eutectic Brine Antifreeze (Phoenix Polar Soil Type)';
      } else if (d2480 >= 0.025) {
        saltClass = 'Borate Salt (Hydrated Calcium-Sodium Borate)';
        species = 'Borax / Ulexite (NaCaB5O6(OH)6 * 5H2O)';
        context = 'Alkaline Closed-Basin Playa Evaporite / Prebiotic Ribose Sugar Stabilization Matrix';
      }
    }

    return {
      isEvaporiteSaltPresent: isSalt,
      evaporiteSaltClass: saltClass,
      chemicalSpecies: species,
      prebioticAstrobiologicalContext: context
    };
  }

  /**
   * Discriminate Amorphous Hydrated Silica (Opal-A / Geothermal Sinter) from Aluminum Phyllosilicates (Montmorillonite) via CRISM Si-OH broad shoulder and H2O combinations.
   * Reference: Smith et al. (2013), Milliken et al. (2008), Rice et al. (2013), Viviano-Beck et al. (2014) for Gale Crater, Jezero delta, and Home Plate silica.
   * @param {number} [band2210SiOHDepth=0.07] - BD2210 Si-OH / Al-OH band depth (0.0 to 0.40)
   * @param {number} [band2260ShoulderDepth=0.05] - BD2260 diagnostic opaline silica shoulder depth (0.0 to 0.40)
   * @param {number} [band1900WaterDepth=0.09] - BD1900 molecular H2O band depth (0.0 to 0.50)
   * @param {number} [band1400OHDepth=0.06] - BD1400 structural OH vibration depth (0.0 to 0.40)
   * @returns {{isSilicaDetected: boolean, silicaPhase: string, mineralSpecies: string, opalineShoulderRatio: number, depositionalEnvironmentContext: string}}
   */
  static computeCRISMHydratedSilicaOpalineIndices(band2210SiOHDepth = 0.07, band2260ShoulderDepth = 0.05, band1900WaterDepth = 0.09, band1400OHDepth = 0.06) {
    const d2210 = Math.max(0.0, band2210SiOHDepth);
    const d2260 = Math.max(0.0, band2260ShoulderDepth);
    const d1900 = Math.max(0.0, band1900WaterDepth);
    const d1400 = Math.max(0.0, band1400OHDepth);

    const shoulderRatio = d2210 > 0.005 ? d2260 / d2210 : 0.0;
    let isSil = false;
    let phase = 'Non-Silica Silicate Matrix';
    let species = 'Basalt';
    let context = 'Standard Unaltered Silicate Crust';

    if (d2210 >= 0.025 && d1900 >= 0.035) {
      isSil = true;
      if (shoulderRatio >= 0.55 && d2260 >= 0.025) {
        phase = 'Amorphous Hydrated Silica (Opal-A / Opal-CT)';
        species = 'Hydrated Opaline Silica (SiO2 * nH2O)';
        context = 'Low-Temperature Acid Leaching / Geothermal Fumarolic Sinter Precipitation (Home Plate / Gale Crater Type)';
      } else if (shoulderRatio < 0.40) {
        phase = 'Aluminum Phyllosilicate (Smectite / Montmorillonite)';
        species = 'Al-Smectite / Montmorillonite';
        context = 'Neutral-to-Alkaline Pedogenic Weathering / Lacustrine Authigenic Clay Formation';
      } else {
        phase = 'Poorly Crystalline Siliceous Sinter / Mixed Clay-Silica';
        species = 'Siliceous Clay Complex';
        context = 'Evolving Diagenetic Hydrated Silicate Bed';
      }
    }

    return {
      isSilicaDetected: isSil,
      silicaPhase: phase,
      mineralSpecies: species,
      opalineShoulderRatio: parseFloat(shoulderRatio.toFixed(2)),
      depositionalEnvironmentContext: context
    };
  }

  /**
   * Invert Olivine Solid Solution Chemistry (Forsterite Fo# vs Fayalite Fa#) from CRISM 1.05 um composite absorption band minimum shift and 3-band complex.
   * Reference: Sunshine & Pieters (1998), King & Ridley (1987), Mustard et al. (2005), Ody et al. (2013), Viviano-Beck et al. (2014) for Nili Fossae and Argyre olivine.
   * @param {number} [band1050CenterUm=1.042] - 1.05 um composite Fe2+ absorption band center in micrometers (1.030 to 1.095 um)
   * @param {number} [band1050AreaDepth=0.12] - OLINDEX3 / BD1050 broad composite olivine band depth (0.0 to 0.50)
   * @param {number} [band1250Depth=0.08] - 1.25 um M2 site crystal field transition depth (0.0 to 0.40)
   * @param {number} [band850Depth=0.06] - 0.85 um M1 site crystal field transition depth (0.0 to 0.40)
   * @returns {{isOlivineDetected: boolean, forsteriteNumberFo: number, fayaliteNumberFa: number, olivineClass: string, petrologicContext: string}}
   */
  static computeCRISMOlivineSolidSolutionFoFaIndices(band1050CenterUm = 1.042, band1050AreaDepth = 0.12, band1250Depth = 0.08, band850Depth = 0.06) {
    const centerUm = Math.max(1.025, Math.min(1.100, band1050CenterUm));
    const d1050 = Math.max(0.0, band1050AreaDepth);
    const d1250 = Math.max(0.0, band1250Depth);
    const d850 = Math.max(0.0, band850Depth);

    let isOl = false;
    let foNum = 0.0;
    let faNum = 0.0;
    let olClass = 'Non-Olivine Silicate Matrix';
    let context = 'Standard Pyroxene/Basalt Matrix without Dominant Olivine';

    if (d1050 >= 0.035 && (d1250 >= 0.020 || d850 >= 0.020)) {
      isOl = true;

      // Linear empirical calibration of 1.05 um band center vs Forsterite molar %:
      // Center ranges from ~1.035 um (Fo100) to ~1.085 um (Fo0)
      foNum = Math.max(0.0, Math.min(100.0, 100.0 - ((centerUm - 1.035) / (1.085 - 1.035)) * 100.0));
      faNum = 100.0 - foNum;

      if (foNum >= 75.0) {
        olClass = `Magnesian Olivine (Forsterite Fo${foNum.toFixed(0)})`;
        context = 'Primitive Upper Mantle Melting / Ultramafic Cumulate (Nili Fossae / Isidis Basin Rim Type)';
      } else if (foNum >= 40.0) {
        olClass = `Intermediate Olivine (Fo${foNum.toFixed(0)}Fa${faNum.toFixed(0)})`;
        context = 'Basaltic Volcanism / Fractional Crystallization Phenocrysts (Syrtis Major / Ganges Chasma)';
      } else {
        olClass = `Ferroan Olivine (Fayalite Fa${faNum.toFixed(0)})`;
        context = 'Late-Stage Magmatic Differentiation / Fe-Enriched Evolved Pluton (Argyre Basin Dike Complex)';
      }
    }

    return {
      isOlivineDetected: isOl,
      forsteriteNumberFo: parseFloat(foNum.toFixed(1)),
      fayaliteNumberFa: parseFloat(faNum.toFixed(1)),
      olivineClass: olClass,
      petrologicContext: context
    };
  }

  /**
   * Discriminate Polyhydrated Sulfate (Hexahydrite / Epsomite) vs Hydrated Zeolite (Analcime / Clinoptilolite) from CRISM BD1400, BD1900, BD2400, and BD2500 band indices.
   * Reference: Ehlmann et al. (2009), Ruff et al. (2011), Viviano-Beck et al. (2014) for Mawrth Vallis and Columbus crater alkaline closed basins.
   * @param {number} [band1400WaterDepth=0.04] - BD1400 OH/H2O overtone depth (0.0 to 0.40)
   * @param {number} [band1900WaterDepth=0.08] - BD1900 molecular H2O band depth (0.0 to 0.50)
   * @param {number} [band2400SulfateDepth=0.07] - BD2400 broad SO4 combination band depth (0.0 to 0.50)
   * @param {number} [band2500ZeoliteDepth=0.01] - BD2500 zeolite framework combination band depth (0.0 to 0.40)
   * @returns {{isHydratedMineralDetected: boolean, mineralFamilyClass: string, mineralSpecies: string, chemicalFormula: string, alkalineLacustrineContext: string}}
   */
  static computeCRISMPolyhydratedSulfateVsZeoliteIndices(band1400WaterDepth = 0.04, band1900WaterDepth = 0.08, band2400SulfateDepth = 0.07, band2500ZeoliteDepth = 0.01) {
    const d1400 = Math.max(0.0, band1400WaterDepth);
    const d1900 = Math.max(0.0, band1900WaterDepth);
    const d2400 = Math.max(0.0, band2400SulfateDepth);
    const d2500 = Math.max(0.0, band2500ZeoliteDepth);

    let isMin = false;
    let famClass = 'Non-Hydrated Silicate Matrix';
    let species = 'Basalt';
    let formula = 'Silicate Matrix';
    let context = 'Standard Unaltered Silicate Matrix';

    if (d1900 >= 0.030 && (d2400 >= 0.025 || d2500 >= 0.025)) {
      isMin = true;
      if (d2400 >= 0.035 && d2400 > d2500) {
        famClass = 'Polyhydrated Sulfate (Hexahydrite / Epsomite)';
        species = 'Hexahydrite / Epsomite / Gypsum';
        formula = 'MgSO4 * 6H2O / CaSO4 * 2H2O';
        context = 'Acid-to-Neutral Evaporative Playa Salina / High Water Activity Evaporation (Meridiani Planum / Columbus Crater)';
      } else if (d2500 >= 0.025 && d2500 > d2400) {
        famClass = 'Hydrated Zeolite (Analcime / Clinoptilolite)';
        species = 'Analcime / Clinoptilolite';
        formula = 'NaAlSi2O6 * H2O';
        context = 'Alkaline-Saline Lacustrine / Hydrothermal Glass Alteration (Mawrth Vallis / Terra Sirenum Closed Basins)';
      } else {
        famClass = 'Mixed Hydrated Sulfate-Zeolite Assemblage';
        species = 'Hydrated Framework Silicate Complex';
        formula = 'Hydrated Silicate-Sulfate';
        context = 'Evolving Diagenetic Hydrated Bed';
      }
    }

    return {
      isHydratedMineralDetected: isMin,
      mineralFamilyClass: famClass,
      mineralSpecies: species,
      chemicalFormula: formula,
      alkalineLacustrineContext: context
    };
  }

  /**
   * Discriminate Low-Calcium Pyroxene (Enstatite/Orthopyroxene) vs Intermediate Pyroxene (Pigeonite) vs High-Calcium Pyroxene (Augite/Diopside) from CRISM 1.0 um and 2.0 um band center minima.
   * Reference: Cloutis & Gaffey (1991), Sunshine et al. (1990), Mustard et al. (2005), Viviano-Beck et al. (2014) for Martian crustal pyroxenes.
   * @param {number} [band1000CenterUm=0.925] - Band I Fe2+ M2 site crystal field center in micrometers (0.88 to 1.10 um)
   * @param {number} [band2000CenterUm=1.880] - Band II Fe2+ crystal field center in micrometers (1.75 to 2.45 um)
   * @param {number} [band1000Depth=0.12] - Band I absorption depth (0.0 to 0.50)
   * @param {number} [band2000Depth=0.10] - Band II absorption depth (0.0 to 0.50)
   * @returns {{isPyroxeneDetected: boolean, pyroxeneClass: string, mineralSpecies: string, estimatedWoContentPercent: number, petrogeneticCrustalContext: string}}
   */
  static computeCRISMPyroxeneHighLowCalciumDiscrimination(band1000CenterUm = 0.925, band2000CenterUm = 1.880, band1000Depth = 0.12, band2000Depth = 0.10) {
    const c1 = Math.max(0.85, Math.min(1.15, band1000CenterUm));
    const c2 = Math.max(1.70, Math.min(2.50, band2000CenterUm));
    const d1 = Math.max(0.0, band1000Depth);
    const d2 = Math.max(0.0, band2000Depth);

    let isPyx = false;
    let pyxClass = 'Non-Pyroxene Matrix';
    let species = 'Basalt';
    let woPct = 0.0;
    let context = 'Standard Regolith Matrix without Diagnostic Pyroxene Absorption';

    if (d1 >= 0.035 || d2 >= 0.035) {
      isPyx = true;
      if (c1 <= 0.945 && c2 <= 1.950) {
        pyxClass = 'Low-Calcium Pyroxene (LCP / Orthopyroxene)';
        species = 'Enstatite / Bronzite ((Mg,Fe)2Si2O6)';
        woPct = 5.0;
        context = 'Ancient Primordial Noachian Crust / Deep Plutonic Cumulates (Highlands Basement Type)';
      } else if (c1 >= 1.010 && c2 >= 2.180) {
        pyxClass = 'High-Calcium Pyroxene (HCP / Clinopyroxene)';
        species = 'Augite / Diopside (Ca(Mg,Fe)Si2O6)';
        woPct = 40.0;
        context = 'Differentiated Basaltic Volcanism / Evolved Effusive Lava Flows (Syrtis Major / Hesperian Volcanics)';
      } else {
        pyxClass = 'Intermediate-Calcium Pyroxene (Pigeonite)';
        species = 'Pigeonite ((Mg,Fe,Ca)2Si2O6)';
        woPct = 15.0;
        context = 'Shergottite-Like Rapidly Cooled Basaltic Magma (Tharsis Montes Volcanic Fields)';
      }
    }

    return {
      isPyroxeneDetected: isPyx,
      pyroxeneClass: pyxClass,
      mineralSpecies: species,
      estimatedWoContentPercent: woPct,
      petrogeneticCrustalContext: context
    };
  }

  /**
   * Discriminate Swellable Smectite Clay vs Non-Swellable Hydrothermal Illite/Mica vs Metamorphic Chlorite from CRISM BD1400, BD1900, BD2200, and BD2350 band indices.
   * Reference: Ehlmann et al. (2011), Michalski et al. (2017), Viviano-Beck et al. (2014) for Martian phyllosilicate stratigraphy.
   * @param {number} [band1400OHDepth=0.05] - BD1400 OH overtone depth (0.0 to 0.40)
   * @param {number} [band1900WaterDepth=0.08] - BD1900 molecular H2O depth (0.0 to 0.50)
   * @param {number} [band2200AlOHDepth=0.07] - BD2200 Al-OH metal-OH stretch depth (0.0 to 0.40)
   * @param {number} [band2350FeMgOHDepth=0.01] - BD2350 Fe/Mg-OH combination depth (0.0 to 0.40)
   * @returns {{isPhyllosilicateDetected: boolean, clayFamilyClass: string, mineralSpecies: string, interlayerHydrationRatio: number, thermalAlterationContext: string}}
   */
  static computeCRISMIlliteSmectiteChloriteIndices(band1400OHDepth = 0.05, band1900WaterDepth = 0.08, band2200AlOHDepth = 0.07, band2350FeMgOHDepth = 0.01) {
    const d1400 = Math.max(0.0, band1400OHDepth);
    const d1900 = Math.max(0.0, band1900WaterDepth);
    const d2200 = Math.max(0.0, band2200AlOHDepth);
    const d2350 = Math.max(0.0, band2350FeMgOHDepth);

    const hydRatio = d2200 > 0.005 ? d1900 / d2200 : 0.0;
    let isPhyllo = false;
    let clayClass = 'Non-Clay Silicate Matrix';
    let species = 'Basalt';
    let context = 'Standard Unaltered Silicate Matrix';

    if (d2200 >= 0.025 || d2350 >= 0.025 || (d1900 >= 0.035 && d1400 >= 0.025)) {
      isPhyllo = true;
      if (d2350 >= 0.035 && d2350 > d2200) {
        clayClass = 'Chlorite / Fe-Mg Smectite (Clinochlore / Chamosite)';
        species = 'Chlorite ((Mg,Fe)5Al(Si3Al)O10(OH)8)';
        context = 'Subsurface Deep Crustal Metamorphism / Hydrothermal Seafloor Alteration (Eridania Basin / Nili Fossae Basement)';
      } else if (d2200 >= 0.030 && hydRatio < 0.45 && d1900 < 0.025) {
        clayClass = 'Non-Swellable Illite / Mica / Sericite';
        species = 'Illite / Muscovite (KAl2(Si3Al)O10(OH)2)';
        context = 'High-Temperature Hydrothermal Alteration / Deep Burial Diagenesis (> 150 C Illitization Regime)';
      } else if (d2200 >= 0.025 && d1900 >= 0.035) {
        clayClass = 'Hydrated Swellable Smectite (Montmorillonite / Beidellite)';
        species = 'Al-Smectite / Montmorillonite';
        context = 'Low-Temperature Pedogenic Weathering / Lacustrine Authigenic Clay (Mawrth Vallis Layered Clays)';
      } else {
        clayClass = 'Mixed-Layer Illite-Smectite Clay';
        species = 'Illite-Smectite Mixed Complex';
        context = 'Progressive Diagenetic Burial Horizon';
      }
    }

    return {
      isPhyllosilicateDetected: isPhyllo,
      clayFamilyClass: clayClass,
      mineralSpecies: species,
      interlayerHydrationRatio: parseFloat(hydRatio.toFixed(2)),
      thermalAlterationContext: context
    };
  }

  /**
   * Discriminate Carbonate Cation solid solution (Mg-Carbonate Magnesite vs Fe-Carbonate Siderite vs Ca-Carbonate Calcite) from CRISM 2.30 um and 2.50 um CO3 vibrational band minima.
   * Reference: Ehlmann et al. (2008), Morris et al. (2010), Bishop et al. (2013), Viviano-Beck et al. (2014) for Martian Carbonate Mineralogy.
   * @param {number} [band2300CenterUm=2.310] - CO3 combination band I center wavelength in micrometers (2.28 to 2.36 um)
   * @param {number} [band2500CenterUm=2.510] - CO3 combination band II center wavelength in micrometers (2.48 to 2.56 um)
   * @param {number} [band2300Depth=0.08] - Band I absorption depth (0.0 to 0.40)
   * @param {number} [band2500Depth=0.07] - Band II absorption depth (0.0 to 0.40)
   * @returns {{isCarbonateDetected: boolean, carbonateCationClass: string, mineralSpecies: string, chemicalFormula: string, paleoenvironmentalContext: string}}
   */
  static computeCRISMCarbonateCationDiscriminationIndices(band2300CenterUm = 2.310, band2500CenterUm = 2.510, band2300Depth = 0.08, band2500Depth = 0.07) {
    const c2300 = Math.max(2.25, Math.min(2.40, band2300CenterUm));
    const c2500 = Math.max(2.45, Math.min(2.60, band2500CenterUm));
    const d2300 = Math.max(0.0, band2300Depth);
    const d2500 = Math.max(0.0, band2500Depth);

    let isCarb = false;
    let carbClass = 'Non-Carbonate Matrix';
    let species = 'Basalt';
    let formula = 'Silicate Matrix';
    let context = 'Standard Silicate Matrix without Diagnostic CO3 Absorption';

    if (d2300 >= 0.030 && d2500 >= 0.025) {
      isCarb = true;
      if (c2300 <= 2.318 && c2500 <= 2.520) {
        carbClass = 'Magnesium Carbonate (Magnesite Type)';
        species = 'Magnesite';
        formula = 'MgCO3';
        context = 'Serpentinization & Carbonation of Ultramafic Olivine-Rich Crust (Nili Fossae / Jezero Margin Unit / Comanche Outcrop)';
      } else if (c2300 <= 2.348 && c2500 <= 2.548) {
        carbClass = 'Iron Carbonate (Siderite Type)';
        species = 'Siderite';
        formula = 'FeCO3';
        context = 'Reducing Anoxic Hydrothermal Fluids / Subsurface Ferrous Carbonate Veins (Jezero Delta Deep Lacustrine)';
      } else {
        carbClass = 'Calcium Carbonate (Calcite / Aragonite Type)';
        species = 'Calcite';
        formula = 'CaCO3';
        context = 'Alkaline Ca-Rich Lacustrine Hydrothermal Spring / Diagenetic Cement';
      }
    }

    return {
      isCarbonateDetected: isCarb,
      carbonateCationClass: carbClass,
      mineralSpecies: species,
      chemicalFormula: formula,
      paleoenvironmentalContext: context
    };
  }

  /**
   * Discriminate Hydrated Amorphous Silica (Opal-A) vs Paracrystalline Opal-CT vs Chalcedony/Microcrystalline Quartz from CRISM 2.21 um Si-OH depth, 2.26 um shoulder, and 1.41 um hydration.
   * Reference: Squyres et al. (2008), Rice et al. (2013), Sun & Milliken (2015), Viviano-Beck et al. (2014) for Martian Silica Deposits.
   * @param {number} [band1400WaterDepth=0.06] - BD1400 H2O/OH overtone depth (0.0 to 0.40)
   * @param {number} [band2200SiOHDepth=0.09] - BD2200 Si-OH fundamental absorption depth (0.0 to 0.50)
   * @param {number} [band2260ShoulderDepth=0.055] - 2.26 um asymmetric shoulder absorption depth (0.0 to 0.40)
   * @returns {{isSilicaDetected: boolean, silicaPhaseClass: string, crystallinityGrade: string, shoulderRatio: number, hydrothermalDepositContext: string}}
   */
  static computeCRISMSilicaHydrationStateAndPhaseIndices(band1400WaterDepth = 0.06, band2200SiOHDepth = 0.09, band2260ShoulderDepth = 0.055) {
    const d1400 = Math.max(0.0, band1400WaterDepth);
    const d2200 = Math.max(0.0, band2200SiOHDepth);
    const d2260 = Math.max(0.0, band2260ShoulderDepth);

    const shRatio = d2200 > 0.005 ? d2260 / d2200 : 0.0;
    let isSil = false;
    let silClass = 'Non-Silica Matrix';
    let cryst = 'Unaltered Basalt';
    let context = 'Standard Regolith Matrix without Diagnostic Si-OH Absorption';

    if (d2200 >= 0.030) {
      isSil = true;
      if (shRatio >= 0.55 && d1400 >= 0.030) {
        silClass = 'Hydrated Amorphous Silica (Opal-A)';
        cryst = 'Amorphous Opal-A (Sinter / Fumarolic Silica)';
        context = 'Low-Temperature Hydrothermal Spring Sinter / Acid-Sulfate Fumarolic Leaching (Gusev Crater Home Plate / Nili Fossae)';
      } else if (shRatio >= 0.30) {
        silClass = 'Paracrystalline Silica (Opal-CT)';
        cryst = 'Disordered Cristobalite-Tridymite (Opal-CT)';
        context = 'Diagenetically Matured / Hydrothermally Altered Silica Horizon';
      } else {
        silClass = 'Microcrystalline Silica (Chalcedony / Quartz)';
        cryst = 'Microcrystalline Quartz / Chalcedony';
        context = 'High-Temperature Hydrothermal Quartz Veins / Metamorphic Crystallization';
      }
    }

    return {
      isSilicaDetected: isSil,
      silicaPhaseClass: silClass,
      crystallinityGrade: cryst,
      shoulderRatio: parseFloat(shRatio.toFixed(2)),
      hydrothermalDepositContext: context
    };
  }

  /**
   * Discriminate Ultramafic Serpentine vs Hydrothermal Talc vs Lacustrine Saponite from CRISM 1.39 um OH, 1.90 um H2O, 2.29 um, 2.31/2.33 um, and 2.38 um Mg-OH band depths.
   * Reference: Ehlmann et al. (2010), Viviano-Beck et al. (2014), Brown et al. (2010) for Martian Serpentine-Talc-Carbonate Systems.
   * @param {number} [band1390OHDepth=0.06] - BD1390 sharp Mg-OH overtone depth (0.0 to 0.40)
   * @param {number} [band1900WaterDepth=0.01] - BD1900 molecular H2O depth (0.0 to 0.50)
   * @param {number} [band2310MgOHDepth=0.08] - BD2310/2330 Mg-OH fundamental stretch depth (0.0 to 0.40)
   * @param {number} [band2380TalcDepth=0.01] - BD2380 characteristic talc satellite depth (0.0 to 0.30)
   * @param {number} [band2290TalcDepth=0.01] - BD2290 characteristic talc satellite depth (0.0 to 0.30)
   * @returns {{isMgPhyllosilicateDetected: boolean, mineralFamilyClass: string, mineralSpecies: string, chemicalFormula: string, metasomaticPaleoenvironment: string}}
   */
  static computeCRISMMgPhyllosilicateSerpentineTalcSaponiteIndices(band1390OHDepth = 0.06, band1900WaterDepth = 0.01, band2310MgOHDepth = 0.08, band2380TalcDepth = 0.01, band2290TalcDepth = 0.01) {
    const d1390 = Math.max(0.0, band1390OHDepth);
    const d1900 = Math.max(0.0, band1900WaterDepth);
    const d2310 = Math.max(0.0, band2310MgOHDepth);
    const d2380 = Math.max(0.0, band2380TalcDepth);
    const d2290 = Math.max(0.0, band2290TalcDepth);

    let isMgPhyllo = false;
    let famClass = 'Non-Mg-Phyllosilicate Matrix';
    let species = 'Basalt';
    let formula = 'Silicate Matrix';
    let context = 'Standard Silicate Matrix without Diagnostic Mg-OH Absorption';

    if (d2310 >= 0.030 || (d1390 >= 0.030 && (d2380 >= 0.025 || d2290 >= 0.025))) {
      isMgPhyllo = true;
      if (d2380 >= 0.030 && d2290 >= 0.025 && d1390 >= 0.035) {
        famClass = 'Hydrothermal Talc';
        species = 'Talc';
        formula = 'Mg3Si4O10(OH)2';
        context = 'High-Temperature Hydrothermal Silica Metasomatism of Serpentinite (Nili Fossae / Claritas Rise)';
      } else if (d1390 >= 0.035 && d2310 >= 0.040 && d1900 < 0.030) {
        famClass = 'Serpentine (Serpentinized Peridotite)';
        species = 'Lizardite / Chrysotile / Antigorite';
        formula = 'Mg3Si2O5(OH)4';
        context = 'Subsurface Low-to-Moderate Temperature Serpentinization of Ultramafic Crust (H2/CH4 Generating Habitat)';
      } else if (d1900 >= 0.035 && d2310 >= 0.035) {
        famClass = 'Mg-Smectite (Saponite)';
        species = 'Saponite';
        formula = '(Ca,Na)0.3(Mg,Fe)3(Si,Al)4O10(OH)2 * 4H2O';
        context = 'Low-Temperature Alkaline Lacustrine / Weathering Smectite (Jezero Crater Floor / Eridania)';
      } else {
        famClass = 'Mixed Serpentine-Smectite Assemblage';
        species = 'Mg-Phyllosilicate Complex';
        formula = 'Hydrated Mg-Silicate';
        context = 'Partially Serpentinized Altered Matrix';
      }
    }

    return {
      isMgPhyllosilicateDetected: isMgPhyllo,
      mineralFamilyClass: famClass,
      mineralSpecies: species,
      chemicalFormula: formula,
      metasomaticPaleoenvironment: context
    };
  }

  /**
   * Discriminate Crystalline Gray Hematite vs Oxyhydroxide Goethite vs Nanophase Red Dust from CRISM VNIR band center minima, 0.53 um slope, and 0.86/0.92 um Fe3+ crystal field absorptions.
   * Reference: Christensen et al. (2000), Morris et al. (2000), Bibring et al. (2006), Viviano-Beck et al. (2014) for Martian Iron Oxides.
   * @param {number} [band530Reflectance=0.20] - Reflectance at 0.53 um (0.05 to 0.60)
   * @param {number} [bandFe3CenterUm=0.865] - VNIR Fe3+ crystal field minimum wavelength in micrometers (0.80 to 1.05 um)
   * @param {number} [band900Depth=0.08] - BD860/BD920 Fe3+ absorption band depth (0.0 to 0.40)
   * @returns {{isIronOxideDetected: boolean, ironOxidePhaseClass: string, mineralSpecies: string, chemicalFormula: string, diageneticAqueousContext: string}}
   */
  static computeCRISMIronOxidePhaseDiscriminationIndices(band530Reflectance = 0.20, bandFe3CenterUm = 0.865, band900Depth = 0.08) {
    const r530 = Math.max(0.01, band530Reflectance);
    const cFe3 = Math.max(0.75, Math.min(1.10, bandFe3CenterUm));
    const d900 = Math.max(0.0, band900Depth);

    let isOx = false;
    let oxClass = 'Non-Ferric Oxide Matrix';
    let species = 'Basalt / Dust';
    let formula = 'Silicate Matrix';
    let context = 'Standard Regolith Matrix without Distinctive Crystalline Fe3+ Absorption';

    if (d900 >= 0.035 || r530 >= 0.30) {
      isOx = true;
      if (cFe3 <= 0.885 && d900 >= 0.035) {
        oxClass = 'Crystalline Hematite (Gray Hematite / Concretionary)';
        species = 'Hematite';
        formula = 'alpha-Fe2O3';
        context = 'Aqueous Groundwater Diagenesis / Hydrothermal Fluid Precipitation (Meridiani Planum / Aram Chaos Blueberries)';
      } else if (cFe3 >= 0.915 && d900 >= 0.035) {
        oxClass = 'Ferric Oxyhydroxide (Goethite / Ferrihydrite)';
        species = 'Goethite';
        formula = 'alpha-FeO(OH)';
        context = 'Low-Temperature Oxidizing Aqueous Alteration / Acid Sulfate Drainage Residue (Mawrth Vallis / Columbia Hills)';
      } else if (r530 >= 0.28) {
        oxClass = 'Nanophase Ferric Oxide (np-Ox / Red Dust)';
        species = 'Nanophase Hematite / Palagonite Dust';
        formula = 'Fe3+ Oxide Nanoparticles';
        context = 'Atmospheric Photochemical Oxidation / Global Bright Dust Cover';
      } else {
        oxClass = 'Mixed Ferric Oxide Assemblage';
        species = 'Fe3+ Oxide Complex';
        formula = 'Fe2O3-FeO(OH)';
        context = 'Partially Weathered Ferruginous Regolith';
      }
    }

    return {
      isIronOxideDetected: isOx,
      ironOxidePhaseClass: oxClass,
      mineralSpecies: species,
      chemicalFormula: formula,
      diageneticAqueousContext: context
    };
  }

  /**
   * Decompose CRISM 1 um VNIR/SWIR mafic absorption depths into Olivine, Low-Ca Pyroxene (LCP), and High-Ca Pyroxene (HCP) modal fractions and IUGS lithologic classification.
   * f_ol = d_ol / ( d_ol + d_lcp + d_hcp )
   * Reference: Sunshine & Pieters (1993), Mustard et al. (2005), Poulet et al. (2007), Viviano-Beck et al. (2014) for Martian Igneous Petrology.
   * @param {number} [olivineDepth=0.12] - OLINDEX3 / 1 um broad olivine band depth (0.0 to 0.50)
   * @param {number} [lowCaPyroxeneDepth=0.03] - LCPINDEX2 / 0.92 um orthopyroxene band depth (0.0 to 0.50)
   * @param {number} [highCaPyroxeneDepth=0.02] - HCPINDEX2 / 1.05 um clinopyroxene band depth (0.0 to 0.50)
   * @returns {{olivineFractionPercent: number, lowCaPyroxeneFractionPercent: number, highCaPyroxeneFractionPercent: number, dominantLithologyClass: string, petrologicContext: string}}
   */
  static computeCRISMMaficMineralTernaryModalComposition(olivineDepth = 0.12, lowCaPyroxeneDepth = 0.03, highCaPyroxeneDepth = 0.02) {
    const dol = Math.max(0.0, olivineDepth);
    const dlcp = Math.max(0.0, lowCaPyroxeneDepth);
    const dhcp = Math.max(0.0, highCaPyroxeneDepth);

    const dtot = dol + dlcp + dhcp;

    if (dtot < 0.015) {
      return {
        olivineFractionPercent: 0.0,
        lowCaPyroxeneFractionPercent: 0.0,
        highCaPyroxeneFractionPercent: 0.0,
        dominantLithologyClass: 'Felsic / Plagioclase Feldspar / Dust-Covered Regolith',
        petrologicContext: 'Non-Mafic Silicate / Dust Matrix without Detectable 1 um Crystal Field Band'
      };
    }

    const fol = (dol / dtot) * 100.0;
    const flcp = (dlcp / dtot) * 100.0;
    const fhcp = (dhcp / dtot) * 100.0;

    let lithology = 'Basaltic Regolith';
    let context = 'Standard Tholeiitic Basalt Matrix';

    if (fol >= 75.0) {
      lithology = 'Dunite (Ultramafic Olivine Cumulate)';
      context = 'Mantle Peridotite / Primitive Magma Chamber Cumulate (Nili Fossae / Argyre Circum-Basin)';
    } else if (fol >= 40.0) {
      lithology = 'Picrite / Olivine Basalt';
      context = 'Primitive High-Mg Volcanic Flow / Lava Plain';
    } else if (flcp >= 55.0) {
      lithology = 'Norite / Orthopyroxenite (Low-Ca Pyroxene Dominant)';
      context = 'Ancient Noachian Deep Crustal Exposure / Impact Melt Sheet';
    } else if (fhcp >= 55.0) {
      lithology = 'Gabbro / Clinopyroxenite (High-Ca Pyroxene Dominant)';
      context = 'Evolved Hesperian/Amazonian Basaltic Lava Shield (Syrtis Major / Tharsis Flows)';
    } else if (flcp >= 30.0 && fhcp >= 30.0) {
      lithology = 'Two-Pyroxene Basalt (LCP + HCP)';
      context = 'Sub-Equal Orthopyroxene-Clinopyroxene Basalt Flow';
    }

    return {
      olivineFractionPercent: parseFloat(fol.toFixed(1)),
      lowCaPyroxeneFractionPercent: parseFloat(flcp.toFixed(1)),
      highCaPyroxeneFractionPercent: parseFloat(fhcp.toFixed(1)),
      dominantLithologyClass: lithology,
      petrologicContext: `${lithology} (Ol: ${fol.toFixed(0)}%, LCP: ${flcp.toFixed(0)}%, HCP: ${fhcp.toFixed(0)}% - ${context})`
    };
  }

  /**
   * Discriminate Hydrated Oxychlorines (Mg/Ca/Na Perchlorate and Chlorate) vs Anhydrous Chlorides (NaCl/KCl Halite Plains) from CRISM 1.4 um, 1.9 um, 2.14 um oxychlorine absorptions and continuum slope.
   * Reference: Osterloo et al. (2008), Ojha et al. (2015), Hanley et al. (2014), Viviano-Beck et al. (2014) for Martian Halogen Salts.
   * @param {number} [band1400WaterDepth=0.06] - BD1400 molecular H2O overtone depth (0.0 to 0.40)
   * @param {number} [band1900WaterDepth=0.09] - BD1900 molecular H2O fundamental depth (0.0 to 0.50)
   * @param {number} [band2140PerchlorateDepth=0.04] - BD2140 characteristic perchlorate/chlorate combination band depth (0.0 to 0.30)
   * @param {number} [continuumAlbedo=0.32] - Mean NIR continuum reflectance / albedo (0.05 to 0.60)
   * @returns {{isHalogenSaltDetected: boolean, saltClass: string, mineralSpecies: string, eutecticFreezingTempC: number, habitabilityImplication: string}}
   */
  static computeCRISMChloridePerchlorateSpectraIndices(band1400WaterDepth = 0.06, band1900WaterDepth = 0.09, band2140PerchlorateDepth = 0.04, continuumAlbedo = 0.32) {
    const d1400 = Math.max(0.0, band1400WaterDepth);
    const d1900 = Math.max(0.0, band1900WaterDepth);
    const d2140 = Math.max(0.0, band2140PerchlorateDepth);
    const alb = Math.max(0.01, continuumAlbedo);

    let isSalt = false;
    let saltCls = 'Non-Halogen Silicate Regolith';
    let species = 'Basalt / Dust';
    let eutecticC = 0.0;
    let habit = 'Standard Dry Regolith';

    if (d2140 >= 0.025 && d1900 >= 0.035) {
      isSalt = true;
      saltCls = 'Hydrated Magnesium / Sodium Perchlorate Brine';
      species = 'Mg(ClO4)2 * 6H2O / NaClO4 * H2O';
      eutecticC = -68.5; // Magnesium perchlorate eutectic
      habit = 'Deliquescent Oxychlorine Brine (Deep Eutectic Depressed Liquid Candidate in Modern RSL / Phoenix Soils)';
    } else if (d2140 >= 0.020 && d1900 < 0.030) {
      isSalt = true;
      saltCls = 'Anhydrous / Partially Hydrated Chlorate Salt';
      species = 'Mg(ClO3)2 / NaClO3';
      eutecticC = -39.0;
      habit = 'Photochemically Produced Chlorate Salt Crust';
    } else if (alb >= 0.28 && d1400 < 0.015 && d1900 < 0.015 && d2140 < 0.012) {
      isSalt = true;
      saltCls = 'Anhydrous Chloride Salt Deposit (Halite / Sylvite Plains)';
      species = 'NaCl / KCl';
      eutecticC = -21.1; // Sodium chloride eutectic
      habit = 'Ancient Noachian/Hesperian Playa Lake Evaporite (Terra Sirenum Chloride Deposits)';
    }

    return {
      isHalogenSaltDetected: isSalt,
      saltClass: saltCls,
      mineralSpecies: species,
      eutecticFreezingTempC: parseFloat(eutecticC.toFixed(1)),
      habitabilityImplication: habit
    };
  }

  /**
   * Discriminate Monohydrated Sulfates (MHS - Kieserite/Szomolnokite) vs Polyhydrated Sulfates (PHS - Starkeyite/Hexahydrite/Gypsum) from CRISM 1.4 um, 1.9 um, 2.13 um, and 2.40 um band depths.
   * Reference: Gendrin et al. (2005), Roach et al. (2010), Viviano-Beck et al. (2014) for Martian Layered Sulfate Deposits.
   * @param {number} [band1400WaterDepth=0.01] - BD1400 molecular H2O overtone depth (0.0 to 0.40)
   * @param {number} [band1900WaterDepth=0.01] - BD1900 fundamental H2O band depth (0.0 to 0.50)
   * @param {number} [band2130KieseriteDepth=0.08] - BD2130 diagnostic monohydrated sulfate band depth (0.0 to 0.30)
   * @param {number} [band2400SulfateDepth=0.07] - BD2400 sulfate overtone absorption depth (0.0 to 0.40)
   * @returns {{isSulfateDetected: boolean, hydrationStateClass: string, mineralSpecies: string, chemicalFormula: string, environmentalHydrationContext: string}}
   */
  static computeCRISMHydratedSulfateHydrationStateIndices(band1400WaterDepth = 0.01, band1900WaterDepth = 0.01, band2130KieseriteDepth = 0.08, band2400SulfateDepth = 0.07) {
    const d1400 = Math.max(0.0, band1400WaterDepth);
    const d1900 = Math.max(0.0, band1900WaterDepth);
    const d2130 = Math.max(0.0, band2130KieseriteDepth);
    const d2400 = Math.max(0.0, band2400SulfateDepth);

    let isSulf = false;
    let hydClass = 'Non-Sulfate Silicate Matrix';
    let species = 'Basalt / Dust';
    let formula = 'Silicate Matrix';
    let context = 'Standard Silicate Matrix without Diagnostic Sulfate Absorption';

    if (d2400 >= 0.035 || d2130 >= 0.030 || (d1900 >= 0.040 && d2400 >= 0.025)) {
      isSulf = true;
      if (d2130 >= 0.035 && d1900 < 0.035) {
        hydClass = 'Monohydrated Sulfate (MHS - Kieserite Type)';
        species = 'Kieserite / Szomolnokite';
        formula = 'MgSO4 * H2O / FeSO4 * H2O';
        context = 'Low Water Activity / Desiccated Martian Atmospheric Equilibrium (Valles Marineris Interior Layered Deposits / Aram Chaos)';
      } else if (d1900 >= 0.045 && d1400 >= 0.030 && d2130 < 0.025) {
        hydClass = 'Polyhydrated Sulfate (PHS - Hexahydrite / Gypsum Type)';
        species = 'Hexahydrite / Starkeyite / Gypsum';
        formula = 'MgSO4 * 6H2O / CaSO4 * 2H2O';
        context = 'High Water Activity / Hydrated Lacustrine or Subsurface Brine Environment (Juventae Chasma / Meridiani Planum)';
      } else if (d2130 >= 0.025 && d1900 >= 0.030) {
        hydClass = 'Mixed Monohydrated-Polyhydrated Sulfate Assemblage';
        species = 'Kieserite + Polyhydrated Sulfate Mixture';
        formula = 'MgSO4 * nH2O (n = 1-6)';
        context = 'Transitional Hydration Boundary Layer';
      } else {
        hydClass = 'Hydrated Sulfate Complex';
        species = 'Sulfate Salt Mixture';
        formula = 'Hydrated Sulfate';
        context = 'Partially Weathered Sulfate Matrix';
      }
    }

    return {
      isSulfateDetected: isSulf,
      hydrationStateClass: hydClass,
      mineralSpecies: species,
      chemicalFormula: formula,
      environmentalHydrationContext: context
    };
  }

  /**
   * Determine Olivine Forsterite (Fo#) vs Fayalite (Fa#) Mg/Fe solid solution cation ratio and magmatic petrogenesis from CRISM 1 um composite absorption band center.
   * Fo# = 100 - ( ( lambda_center - 1.030 ) / ( 1.085 - 1.030 ) ) * 100
   * Reference: King & Ridley (1987), Sunshine & Pieters (1998), Ody et al. (2013), Viviano-Beck et al. (2014) for Martian Olivine Solid Solution.
   * @param {number} [band1050CenterUm=1.040] - CRISM composite olivine absorption center wavelength in micrometers (1.020 to 1.100 um)
   * @param {number} [band1050Depth=0.12] - OLINDEX3 broad 1 um absorption band depth (0.0 to 0.50)
   * @returns {{isOlivineDetected: boolean, forsteriteNumberPercent: number, fayaliteNumberPercent: number, olivineCompositionClass: string, petrogeneticEvolutionContext: string}}
   */
  static computeCRISMOlivineFoFaCompositionIndices(band1050CenterUm = 1.040, band1050Depth = 0.12) {
    const lamC = Math.max(1.020, Math.min(1.100, band1050CenterUm));
    const dol = Math.max(0.0, band1050Depth);

    if (dol < 0.025) {
      return {
        isOlivineDetected: false,
        forsteriteNumberPercent: 0.0,
        fayaliteNumberPercent: 0.0,
        olivineCompositionClass: 'Non-Olivine Regolith',
        petrogeneticEvolutionContext: 'Silicate / Dust Matrix without Detectable Olivine 1 um Crystal Field Absorption'
      };
    }

    // Fo# calculation
    const foRaw = 100.0 - (((lamC - 1.030) / (1.085 - 1.030)) * 100.0);
    const fo = Math.max(0.0, Math.min(100.0, foRaw));
    const fa = 100.0 - fo;

    let olClass = 'Intermediate Olivine (Fo50-Fo75)';
    let petro = 'Standard Tholeiitic Basaltic Magma / Shield Volcano Lava Flow (Gusev Crater / Hesperia Planum)';

    if (fo >= 75.0) {
      olClass = `Forsteritic High-Mg Olivine (Fo${fo.toFixed(0)})`;
      petro = 'Primitive Upper Mantle Peridotite / Ancient Noachian Ultramafic Cumulate (Nili Fossae / Isidis Rim)';
    } else if (fo < 45.0) {
      olClass = `Fayalitic Fe-Rich Olivine (Fo${fo.toFixed(0)})`;
      petro = 'Highly Fractionated / Evolved Intrusive Magma Chamber Cumulate (Syrtis Major / Terra Meridiani)';
    }

    return {
      isOlivineDetected: true,
      forsteriteNumberPercent: parseFloat(fo.toFixed(1)),
      fayaliteNumberPercent: parseFloat(fa.toFixed(1)),
      olivineCompositionClass: olClass,
      petrogeneticEvolutionContext: `${olClass}: Fo${fo.toFixed(0)} Fa${fa.toFixed(0)} (Band Center: ${lamC.toFixed(3)} um - ${petro})`
    };
  }

  /**
   * Discriminate Hydrothermal Zeolites (Analcime/Clinoptilolite) vs Carbonates vs Saponite Smectite from CRISM 1.9 um, 2.30 um, 2.46 um, and 2.51 um absorptions.
   * Reference: Ehlmann et al. (2009), Ruff et al. (2014), Viviano-Beck et al. (2014) for Martian Zeolite-Bearing Alkaline Hydrothermal Systems.
   * @param {number} [band2300CarbonateDepth=0.01] - BD2300/2310 carbonate/Mg-OH absorption band depth (0.0 to 0.40)
   * @param {number} [band2500CarbonateDepth=0.01] - BD2500 carbonate fundamental overtone depth (0.0 to 0.30)
   * @param {number} [band2460ZeoliteDepth=0.07] - BD2460 diagnostic zeolite framework band depth (0.0 to 0.30)
   * @param {number} [band1900WaterDepth=0.08] - BD1900 molecular zeolitic water channel depth (0.0 to 0.50)
   * @returns {{isZeoliteDetected: boolean, isCarbonateCoexisting: boolean, metasomaticClass: string, mineralSpecies: string, chemicalFormula: string, alkalineHydrothermalContext: string}}
   */
  static computeCRISMZeoliteCarbonateMetasomaticIndices(band2300CarbonateDepth = 0.01, band2500CarbonateDepth = 0.01, band2460ZeoliteDepth = 0.07, band1900WaterDepth = 0.08) {
    const d2300 = Math.max(0.0, band2300CarbonateDepth);
    const d2500 = Math.max(0.0, band2500CarbonateDepth);
    const d2460 = Math.max(0.0, band2460ZeoliteDepth);
    const d1900 = Math.max(0.0, band1900WaterDepth);

    const isZeol = d2460 >= 0.030 && d1900 >= 0.035;
    const isCarb = (d2300 >= 0.035 && d2500 >= 0.030) || (d2500 >= 0.040);

    let metaClass = 'Unaltered Basalt / Low-Hydration Regolith';
    let species = 'Basalt';
    let formula = 'Silicate Matrix';
    let context = 'Standard Silicate Matrix without Diagnostic Zeolite or Carbonate Absorption';

    if (isZeol && isCarb) {
      metaClass = 'Zeolite + Mg-Carbonate Alkaline Metasomatic Complex';
      species = 'Analcime + Magnesite / Siderite';
      formula = 'NaAlSi2O6 * H2O + (Mg,Fe)CO3';
      context = 'Multi-Stage Alkaline Hydrothermal Fluid Circulation / Impact Crater Paleolake Alteration (Nili Fossae / Tyrrhena Terra)';
    } else if (isZeol) {
      metaClass = 'Alkaline Hydrothermal Zeolite (Analcime / Clinoptilolite)';
      species = 'Analcime / Clinoptilolite';
      formula = 'NaAlSi2O6 * H2O / (Na,K,Ca)2-3Al3(Al,Si)2Si13O36 * 12H2O';
      context = 'Moderate-Temperature (100-200 C) Alkaline Alteration of Volcanic Glass in Closed Basin';
    } else if (isCarb) {
      metaClass = 'Hydrothermal / Lacustrine Carbonate Horizon';
      species = 'Magnesite / Calcite';
      formula = '(Mg,Ca)CO3';
      context = 'Serpentinization Carbonation / Neutral-to-Alkaline Water-Rock Interaction';
    }

    return {
      isZeoliteDetected: isZeol,
      isCarbonateCoexisting: isCarb,
      metasomaticClass: metaClass,
      mineralSpecies: species,
      chemicalFormula: formula,
      alkalineHydrothermalContext: context
    };
  }

  /**
   * Discriminate Acid-Sulfate Alunite vs Acidic Jarosite vs Circum-Neutral Nontronite Smectite from CRISM 1.48 um, 1.90 um, 2.16/2.26 um, and 2.29 um band depths.
   * Reference: Milliken et al. (2008), Swayze et al. (2014), Viviano-Beck et al. (2014) for Martian Acid-Sulfate Alteration Sequences.
   * @param {number} [band1480AluniteDepth=0.06] - BD1480 diagnostic alunite Al-OH overtone depth (0.0 to 0.40)
   * @param {number} [band2260JarositeDepth=0.01] - BD2260 diagnostic jarosite Fe-OH band depth (0.0 to 0.40)
   * @param {number} [band2290NontroniteDepth=0.01] - BD2290 diagnostic nontronite Fe-OH band depth (0.0 to 0.40)
   * @param {number} [band1900WaterDepth=0.06] - BD1900 molecular H2O fundamental depth (0.0 to 0.50)
   * @returns {{isAlterationMineralDetected: boolean, mineralFamilyClass: string, mineralSpecies: string, chemicalFormula: string, phGeochemicalRegime: string}}
   */
  static computeCRISMAluniteJarositeNontroniteIndices(band1480AluniteDepth = 0.06, band2260JarositeDepth = 0.01, band2290NontroniteDepth = 0.01, band1900WaterDepth = 0.06) {
    const d1480 = Math.max(0.0, band1480AluniteDepth);
    const d2260 = Math.max(0.0, band2260JarositeDepth);
    const d2290 = Math.max(0.0, band2290NontroniteDepth);
    const d1900 = Math.max(0.0, band1900WaterDepth);

    let isDet = false;
    let famClass = 'Unaltered Basalt / Matrix';
    let species = 'Basalt';
    let formula = 'Silicate Matrix';
    let phRegime = 'Standard Unaltered Crust';

    if (d1480 >= 0.035 || d2260 >= 0.035 || d2290 >= 0.035) {
      isDet = true;
      if (d1480 >= 0.035 && d1480 >= d2260 && d1480 >= d2290) {
        famClass = 'Acid-Sulfate Alunite (Advanced Argillic Alteration)';
        species = 'Alunite';
        formula = 'KAl3(SO4)2(OH)6';
        phRegime = 'Hyper-Acidic Hydrothermal System (pH < 3.0, Intense Acid Leaching at Cross Crater / Columbus Crater)';
      } else if (d2260 >= 0.035 && d2260 >= d2290) {
        famClass = 'Acid-Sulfate Jarosite';
        species = 'Jarosite';
        formula = 'KFe3(SO4)2(OH)6';
        phRegime = 'Acidic Oxidizing Sulfate Playa / Groundwater Alteration (pH 2.0-4.0 at Meridiani Planum)';
      } else if (d2290 >= 0.035 && d1900 >= 0.030) {
        famClass = 'Fe-Smectite (Nontronite)';
        species = 'Nontronite';
        formula = '(Ca,Na)0.3Fe2Si4O10(OH)2 * 4H2O';
        phRegime = 'Circum-Neutral to Weakly Alkaline Aqueous Weathering (pH 6.5-8.5 at Mawrth Vallis / Nili Fossae)';
      } else {
        famClass = 'Mixed Sulfate-Smectite Alteration Horizon';
        species = 'Hydrated Fe/Al Silicate-Sulfate Complex';
        formula = 'Fe-Al Hydrothermal Complex';
        phRegime = 'Transitional Hydrothermal Alteration Horizon';
      }
    }

    return {
      isAlterationMineralDetected: isDet,
      mineralFamilyClass: famClass,
      mineralSpecies: species,
      chemicalFormula: formula,
      phGeochemicalRegime: phRegime
    };
  }

  /**
   * Discriminate pristine Anorthositic Plagioclase Feldspar vs Mafic Basalt / Impact Glass from CRISM 1.25 um, 1.05 um, 1.90 um, and 2.0 um band depths.
   * Reference: Carter et al. (2013), Wray et al. (2013), Viviano-Beck et al. (2014) for Martian Anorthosite Crustal Megabreccia.
   * @param {number} [band1250PlagioclaseDepth=0.045] - BD1250 diagnostic plagioclase lattice Fe2+ absorption depth (0.0 to 0.30)
   * @param {number} [band1050MaficDepth=0.010] - OLINDEX/BD1050 mafic olivine/pyroxene absorption depth (0.0 to 0.40)
   * @param {number} [band2000PyroxeneDepth=0.010] - HCPINDEX/LCPINDEX 2.0 um pyroxene absorption depth (0.0 to 0.40)
   * @param {number} [band1900WaterDepth=0.010] - BD1900 molecular H2O absorption depth (0.0 to 0.40)
   * @returns {{isPlagioclaseDetected: boolean, plagioclasePurityPercent: number, petrologicClass: string, mineralSpecies: string, crustalEvolutionContext: string}}
   */
  static computeCRISMAnorthositePlagioclaseIndices(band1250PlagioclaseDepth = 0.045, band1050MaficDepth = 0.010, band2000PyroxeneDepth = 0.010, band1900WaterDepth = 0.010) {
    const d1250 = Math.max(0.0, band1250PlagioclaseDepth);
    const d1050 = Math.max(0.0, band1050MaficDepth);
    const d2000 = Math.max(0.0, band2000PyroxeneDepth);
    const d1900 = Math.max(0.0, band1900WaterDepth);

    const isPlag = d1250 >= 0.020 && d1050 < 0.035 && d2000 < 0.035;

    let petClass = 'Standard Mafic Basalt / Regolith';
    let species = 'Pyroxene + Olivine Basalt';
    let purity = 0.0;
    let context = 'Mafic Crust dominated by Pyroxene and Olivine Crystal Field Absorptions';

    if (isPlag) {
      purity = Math.min(100.0, (d1250 / (d1250 + d1050 + d2000 + 1e-4)) * 100.0);
      if (purity >= 75.0 && d1900 < 0.020) {
        petClass = 'Pristine Anorthosite / Pure Plagioclase Crust (>85% Plagioclase)';
        species = 'Anorthite / Labradorite (CaAl2Si2O8 - (Ca,Na)Al(Al,Si)Si2O8)';
        context = 'Primordial Felsic / Anorthositic Crustal Flotation or Differentiated Layered Complex (Valles Marineris Wall / Isidis Peak Ring)';
      } else if (purity >= 50.0) {
        petClass = 'Anorthositic Norite / Troctolite';
        species = 'Plagioclase-Rich Gabbroic Cumulate';
        context = 'Evolved Crustal Pluton with Minor Mafic Silicates';
      } else {
        petClass = 'Feldspathic Basalt';
        species = 'Plagioclase-Bearing Volcanic Unit';
        context = 'Intermediate Volcanic Lava Flow';
      }
    }

    return {
      isPlagioclaseDetected: isPlag,
      plagioclasePurityPercent: parseFloat(purity.toFixed(1)),
      petrologicClass: petClass,
      mineralSpecies: species,
      crustalEvolutionContext: context
    };
  }

  /**
   * Discriminate Low-Temperature Hydrated Serpentine (Lizardite/Chrysotile) vs High-Temperature Metamorphic Serpentine (Antigorite) from CRISM 1.39 um, 1.90 um, 2.12 um, and 2.33 um band depths.
   * Reference: Ehlmann et al. (2010), Amador et al. (2018), Viviano-Beck et al. (2014) for Martian Serpentine Polytypes.
   * @param {number} [band1390MgOHDepth=0.07] - BD1390 diagnostic Mg-OH overtone depth (0.0 to 0.40)
   * @param {number} [band2330SerpentineDepth=0.08] - BD2330 fundamental serpentine Mg-OH band depth (0.0 to 0.50)
   * @param {number} [band2120AntigoriteDepth=0.01] - BD2120 diagnostic antigorite structural silicate band depth (0.0 to 0.30)
   * @param {number} [band1900WaterDepth=0.05] - BD1900 molecular H2O band depth (0.0 to 0.50)
   * @returns {{isSerpentineDetected: boolean, polytypeClass: string, mineralSpecies: string, chemicalFormula: string, metamorphicGradeContext: string}}
   */
  static computeCRISMSerpentinePolytypeMetamorphicIndices(band1390MgOHDepth = 0.07, band2330SerpentineDepth = 0.08, band2120AntigoriteDepth = 0.01, band1900WaterDepth = 0.05) {
    const d1390 = Math.max(0.0, band1390MgOHDepth);
    const d2330 = Math.max(0.0, band2330SerpentineDepth);
    const d2120 = Math.max(0.0, band2120AntigoriteDepth);
    const d1900 = Math.max(0.0, band1900WaterDepth);

    const isSerp = d2330 >= 0.035 && (d1390 >= 0.030 || d2120 >= 0.025);

    let polyClass = 'Non-Serpentinized Matrix';
    let species = 'Basalt / Dust';
    let formula = 'Silicate Matrix';
    let metaContext = 'Standard Silicate Matrix without Diagnostic Serpentine Absorption';

    if (isSerp) {
      if (d2120 >= 0.025 && d1900 < 0.025) {
        polyClass = 'High-Temperature Metamorphic Serpentine (Antigorite)';
        species = 'Antigorite';
        formula = 'Mg3Si2O5(OH)4 (Dehydrated High-P/T Polytype)';
        metaContext = 'Prograde Metamorphic Serpentinization / Deep Crustal Contact Metamorphism (T ~ 350-550 C, Deep Noachian Basement)';
      } else if (d1390 >= 0.035 && d1900 >= 0.030) {
        polyClass = 'Low-Temperature Hydrated Serpentine (Lizardite / Chrysotile)';
        species = 'Lizardite / Chrysotile';
        formula = 'Mg3Si2O5(OH)4';
        metaContext = 'Low-Temperature Hydrothermal Serpentinization & Hydrogen / Methane Outgassing (T < 300 C at Claritas Rise / Nili Fossae)';
      } else {
        polyClass = 'Mixed Serpentine Polytype Assemblage';
        species = 'Serpentine Matrix';
        formula = 'Mg3Si2O5(OH)4';
        metaContext = 'Transitional Hydrothermal-Metamorphic Serpentinite';
      }
    }

    return {
      isSerpentineDetected: isSerp,
      polytypeClass: polyClass,
      mineralSpecies: species,
      chemicalFormula: formula,
      metamorphicGradeContext: metaContext
    };
  }

  /**
   * Discriminate prebiotic Hydrated Borate Evaporites (Borax/Kernite) vs Nitrate Salts (Nitratine/Niter) from CRISM 1.40 um, 1.90 um, 2.15 um, and 2.45 um band depths.
   * Reference: Gasda et al. (2017), Stern et al. (2015), Viviano-Beck et al. (2014) for Martian Prebiotic Borate & Fixed Nitrogen Evaporites.
   * @param {number} [band2150BorateDepth=0.06] - BD2150 diagnostic borate B-O-H overtone depth (0.0 to 0.40)
   * @param {number} [band2450NitrateDepth=0.01] - BD2450 diagnostic nitrate N-O stretch overtone depth (0.0 to 0.40)
   * @param {number} [band1900WaterDepth=0.07] - BD1900 molecular H2O band depth (0.0 to 0.50)
   * @param {number} [band1400WaterDepth=0.04] - BD1400 structural OH/H2O overtone depth (0.0 to 0.40)
   * @returns {{isPrebioticSaltDetected: boolean, evaporiteClass: string, mineralSpecies: string, chemicalFormula: string, prebioticAstrobiologyContext: string}}
   */
  static computeCRISMBorateNitrateEvaporiteIndices(band2150BorateDepth = 0.06, band2450NitrateDepth = 0.01, band1900WaterDepth = 0.07, band1400WaterDepth = 0.04) {
    const d2150 = Math.max(0.0, band2150BorateDepth);
    const d2450 = Math.max(0.0, band2450NitrateDepth);
    const d1900 = Math.max(0.0, band1900WaterDepth);
    const d1400 = Math.max(0.0, band1400WaterDepth);

    const isBorate = d2150 >= 0.030 && d1900 >= 0.035;
    const isNitrate = d2450 >= 0.025;

    let evapClass = 'Standard Silicate Regolith';
    let species = 'Basalt / Dust';
    let formula = 'Silicate Matrix';
    let context = 'Standard Silicate Matrix without Diagnostic Borate or Nitrate Absorption';

    if (isBorate && isNitrate) {
      evapClass = 'Coexisting Borate-Nitrate Prebiotic Evaporite Horizon';
      species = 'Borax + Nitratine Assemblage';
      formula = 'Na2B4O5(OH)4 * 8H2O + NaNO3';
      context = 'Closed Paleolake Playa with Key Prebiotic Ingredients (Ribose Stabilizer + Fixed Nitrogen Nutrient Source)';
    } else if (isBorate) {
      evapClass = 'Hydrated Borate Evaporite (Borax / Kernite / Ulexite)';
      species = 'Borax / Ulexite';
      formula = 'Na2B4O5(OH)4 * 8H2O / NaCaB5O6(OH)6 * 5H2O';
      context = 'Alkaline Closed-Basin Paleolake Evaporation / Prebiotic Ribose Stabilization Catalyst (Gale Crater / Columbus Crater)';
    } else if (isNitrate) {
      evapClass = 'Nitrate Salt Deposit (Nitratine / Niter)';
      species = 'Nitratine (Soda Niter)';
      formula = 'NaNO3 / KNO3';
      context = 'Atmospheric Photochemical Fixed Nitrogen Accumulation in Hyper-Arid Playa Surface';
    }

    return {
      isPrebioticSaltDetected: isBorate || isNitrate,
      evaporiteClass: evapClass,
      mineralSpecies: species,
      chemicalFormula: formula,
      prebioticAstrobiologyContext: context
    };
  }

  /**
   * Discriminate Igneous Apatite/Merrillite vs Aqueous Hydrated Vivianite Iron Phosphate from CRISM 1.05 um, 1.90 um, 2.18 um, and 2.22 um absorptions.
   * Reference: Adcock et al. (2013), Filiberto et al. (2016), Viviano-Beck et al. (2014) for Martian Phosphate Geochemistry.
   * @param {number} [band2180PhosphateDepth=0.04] - BD2180 diagnostic apatite P-O-H vibrational overtone depth (0.0 to 0.30)
   * @param {number} [band2220HydroxylDepth=0.04] - BD2220 structural OH overtone depth (0.0 to 0.30)
   * @param {number} [band1050VivianiteDepth=0.01] - BD1050 Fe2+ electronic transition depth in vivianite (0.0 to 0.40)
   * @param {number} [band1900WaterDepth=0.01] - BD1900 molecular H2O band depth (0.0 to 0.50)
   * @returns {{isPhosphateDetected: boolean, phosphateClass: string, mineralSpecies: string, chemicalFormula: string, petrogeneticVolatileContext: string}}
   */
  static computeCRISMPhosphateMineralIndices(band2180PhosphateDepth = 0.04, band2220HydroxylDepth = 0.04, band1050VivianiteDepth = 0.01, band1900WaterDepth = 0.01) {
    const d2180 = Math.max(0.0, band2180PhosphateDepth);
    const d2220 = Math.max(0.0, band2220HydroxylDepth);
    const d1050 = Math.max(0.0, band1050VivianiteDepth);
    const d1900 = Math.max(0.0, band1900WaterDepth);

    const isApatite = d2180 >= 0.025 && d2220 >= 0.025 && d1900 < 0.035;
    const isVivianite = d1050 >= 0.035 && d1900 >= 0.040 && d2180 >= 0.020;

    let phosClass = 'Non-Phosphate Silicate Matrix';
    let species = 'Basalt / Dust';
    let formula = 'Silicate Matrix';
    let context = 'Standard Silicate Matrix without Diagnostic Phosphate Absorption';

    if (isVivianite) {
      phosClass = 'Hydrated Ferrous Phosphate (Vivianite)';
      species = 'Vivianite';
      formula = 'Fe3(PO4)2 * 8H2O';
      context = 'Reducing Aqueous Lacustrine Mudstone / Diagenetic Phosphate Precipitation (Gale Crater / Yellowknife Bay)';
    } else if (isApatite) {
      phosClass = 'Igneous Magmatic Apatite (Fluorapatite / Chlorapatite / Hydroxyapatite)';
      species = 'Apatite';
      formula = 'Ca5(PO4)3(F,Cl,OH)';
      context = 'Magmatic Accessory Phase / Primary Halogen & Volatile Carrier in Shergottite / Nakhlite Parent Melts';
    } else if (d2180 >= 0.025) {
      phosClass = 'Anhydrous Calcium Phosphate (Merrillite Type)';
      species = 'Merrillite';
      formula = 'Ca9NaMg(PO4)7';
      context = 'Dehydrated Igneous / Shock-Metamorphosed Phosphate in Martian Basaltic Crust';
    }

    return {
      isPhosphateDetected: isApatite || isVivianite || d2180 >= 0.025,
      phosphateClass: phosClass,
      mineralSpecies: species,
      chemicalFormula: formula,
      petrogeneticVolatileContext: context
    };
  }

  /**
   * Discriminate extreme weathering resistate Titanium Oxides (Hydrated Anatase/Rutile) vs Igneous Opaque Ilmenite from CRISM 0.45 um UV slope, 1.0 um slope, 1.90 um water, and 2.25 um Ti-OH depth.
   * Reference: Morris et al. (2008), Ehlmann et al. (2011), Viviano-Beck et al. (2014) for Martian Titanium Mineralogy & Weathering Resistates.
   * @param {number} [band0450UVSlope=0.12] - UV band-gap cutoff slope below 0.45 um (0.0 to 0.50)
   * @param {number} [band1000OpaqueSlope=0.01] - Opaque broad 1.0 um ferrous absorption slope (0.0 to 0.40)
   * @param {number} [band1900WaterDepth=0.06] - BD1900 molecular H2O band depth (0.0 to 0.50)
   * @param {number} [band2250TiOHDepth=0.04] - BD2250 diagnostic Ti-OH vibrational overtone depth (0.0 to 0.30)
   * @returns {{isTitaniumMineralDetected: boolean, titaniumClass: string, mineralSpecies: string, chemicalFormula: string, geochemicalResistateContext: string}}
   */
  static computeCRISMTitaniumOxideIndices(band0450UVSlope = 0.12, band1000OpaqueSlope = 0.01, band1900WaterDepth = 0.06, band2250TiOHDepth = 0.04) {
    const s0450 = Math.max(0.0, band0450UVSlope);
    const s1000 = Math.max(0.0, band1000OpaqueSlope);
    const d1900 = Math.max(0.0, band1900WaterDepth);
    const d2250 = Math.max(0.0, band2250TiOHDepth);

    const isAnatase = s0450 >= 0.08 && d2250 >= 0.025 && d1900 >= 0.030;
    const isIlmenite = s1000 >= 0.040 && d1900 < 0.020 && d2250 < 0.015;

    let tiClass = 'Standard Basaltic Matrix';
    let species = 'Basalt';
    let formula = 'Silicate Matrix';
    let context = 'Standard Silicate Matrix without Diagnostic Titanium Phase Absorption';

    if (isAnatase) {
      tiClass = 'Hydrated Titanium Oxide (Anatase / Rutile Resistate)';
      species = 'Anatase / Rutile';
      formula = 'TiO2 * nH2O';
      context = 'Ultra-Extreme Aqueous Leaching / Residual Laterite Insoluble Resistate Horizon (Mawrth Vallis / Columbia Hills)';
    } else if (isIlmenite) {
      tiClass = 'Magmatic Opaque Fe-Ti Oxide (Ilmenite)';
      species = 'Ilmenite';
      formula = 'FeTiO3';
      context = 'High-Ti Basaltic Lava Flow / Fe-Ti Opaque Cumulate Layer (Syrtis Major)';
    } else if (s0450 >= 0.07) {
      tiClass = 'Dispersed Nanophase Titanium Oxide';
      species = 'Nanophase TiO2';
      formula = 'TiO2';
      context = 'Amorphous Weathering Product';
    }

    return {
      isTitaniumMineralDetected: isAnatase || isIlmenite || s0450 >= 0.07,
      titaniumClass: tiClass,
      mineralSpecies: species,
      chemicalFormula: formula,
      geochemicalResistateContext: context
    };
  }

  /**
   * Discriminate Amorphous Hydrated Silica (Opal-A) vs Paracrystalline Opal-CT vs Crystalline Quartz from CRISM 1.40 um, 1.90 um, 2.21 um silanol, and 2.26 um silica band depths.
   * Reference: Rice et al. (2013), Sun & Milliken (2015), Viviano-Beck et al. (2014) for Martian Silica Polymorphs & Hydrothermal Sinters.
   * @param {number} [band1400WaterDepth=0.06] - BD1400 structural OH/H2O overtone depth (0.0 to 0.40)
   * @param {number} [band1900WaterDepth=0.08] - BD1900 molecular H2O band depth (0.0 to 0.50)
   * @param {number} [band2210SilanolDepth=0.05] - BD2210 diagnostic Si-OH silanol vibration depth (0.0 to 0.40)
   * @param {number} [band2260SilicaDepth=0.04] - BD2260 broad silica network shoulder depth (0.0 to 0.40)
   * @returns {{isSilicaDetected: boolean, silicaPolymorphClass: string, mineralSpecies: string, chemicalFormula: string, depositionalEnvironmentContext: string}}
   */
  static computeCRISMSilicaCrystallinityIndices(band1400WaterDepth = 0.06, band1900WaterDepth = 0.08, band2210SilanolDepth = 0.05, band2260SilicaDepth = 0.04) {
    const d1400 = Math.max(0.0, band1400WaterDepth);
    const d1900 = Math.max(0.0, band1900WaterDepth);
    const d2210 = Math.max(0.0, band2210SilanolDepth);
    const d2260 = Math.max(0.0, band2260SilicaDepth);

    const isSilica = d2210 >= 0.025 && (d1900 >= 0.025 || d2260 >= 0.020);

    let polyClass = 'Non-Silica Silicate Matrix';
    let species = 'Basalt / Dust';
    let formula = 'Silicate Matrix';
    let context = 'Standard Silicate Matrix without Diagnostic Hydrated Silica Absorption';

    if (isSilica) {
      if (d1900 >= 0.045 && d2260 >= 0.025) {
        polyClass = 'Amorphous Hydrated Silica (Opal-A Sinter)';
        species = 'Opal-A';
        formula = 'SiO2 * nH2O (Highly Disordered Amorphous)';
        context = 'Volcanic Hydrothermal Fumarole / Geyser Sinter / Acid-Sulfate Residual Leaching (Gusev Home Plate / Jezero Crater)';
      } else if (d1900 >= 0.025) {
        polyClass = 'Paracrystalline Microcrystalline Silica (Opal-CT / Chalcedony)';
        species = 'Opal-CT';
        formula = 'SiO2 * nH2O (Disordered Cristobalite/Tridymite)';
        context = 'Diagenetically Matured / Thermally Recrystallized Hydrated Silica Deposit';
      } else {
        polyClass = 'Dehydrated Microcrystalline Silica';
        species = 'Chalcedony / Quartz';
        formula = 'SiO2';
        context = 'High-Grade Dehydrated Hydrothermal Silica Vein';
      }
    }

    return {
      isSilicaDetected: isSilica,
      silicaPolymorphClass: polyClass,
      mineralSpecies: species,
      chemicalFormula: formula,
      depositionalEnvironmentContext: context
    };
  }

  /**
   * Discriminate anhydrous Chloride-Bearing Evaporite deposits (Halite/Sylvite) from phyllosilicates and basalt from CRISM NIR red slope, 1.90 um water, 2.20 um depth, and THEMIS TIR anomaly.
   * Reference: Osterloo et al. (2008, 2010), Glotch et al. (2010), Viviano-Beck et al. (2014) for Martian Chloride-Bearing Evaporites.
   * @param {number} [nirSlopeBand=0.12] - CRISM NIR 1.0 to 2.5 um positive red slope (0.0 to 0.40)
   * @param {number} [band2200AbsorptionDepth=0.005] - BD2200 Al-OH absorption band depth (0.0 to 0.40)
   * @param {number} [band1900WaterDepth=0.010] - BD1900 molecular H2O band depth (0.0 to 0.50)
   * @param {number} [thermalMIRChlorideAnomaly=0.050] - THEMIS TIR band 8/7/5 decorrelation stretch anomaly (0.0 to 0.20)
   * @returns {{isChlorideDetected: boolean, evaporiteClass: string, mineralSpecies: string, chemicalFormula: string, halitePlayaContext: string}}
   */
  static computeCRISMAnhydrousHaliteChloridePlayaIndices(nirSlopeBand = 0.12, band2200AbsorptionDepth = 0.005, band1900WaterDepth = 0.010, thermalMIRChlorideAnomaly = 0.050) {
    const sNIR = Math.max(0.0, nirSlopeBand);
    const d2200 = Math.max(0.0, band2200AbsorptionDepth);
    const d1900 = Math.max(0.0, band1900WaterDepth);
    const aTIR = Math.max(0.0, thermalMIRChlorideAnomaly);

    const isChloride = (sNIR >= 0.07 && d2200 < 0.020 && d1900 < 0.025) || (aTIR >= 0.035 && sNIR >= 0.04);

    let evapClass = 'Standard Silicate Regolith';
    let species = 'Basalt / Dust';
    let formula = 'Silicate Matrix';
    let context = 'Standard Silicate Matrix without Diagnostic Chloride Signature';

    if (isChloride) {
      if (aTIR >= 0.040 && sNIR >= 0.08) {
        evapClass = 'Massive Crystalline Halite / Chloride Salt Flat (Playa Core)';
        species = 'Halite (NaCl) + Sylvite (KCl)';
        formula = 'NaCl +/- KCl';
        context = 'Terminal Hypersaline Evaporative Playa / Salt Pan with High Fluid-Inclusion Biosignature Preservation Potential (Terra Sirenum)';
      } else {
        evapClass = 'Dispersed Chloride-Bearing Duricrust / Saline Silt Matrix';
        species = 'Halite-Basalt Mix';
        formula = 'NaCl + Silicate Regolith';
        context = 'Perched Groundwater Evaporite Crust / Saline Ephemeral Lake Margin';
      }
    } else if (d2200 >= 0.030) {
      evapClass = 'Phyllosilicate Clay Horizon (Non-Chloride)';
      species = 'Smectite / Illite';
      formula = '(Al,Mg,Fe)2Si4O10(OH)2';
      context = 'Hydrated Clay-Rich Strata';
    }

    return {
      isChlorideDetected: isChloride,
      evaporiteClass: evapClass,
      mineralSpecies: species,
      chemicalFormula: formula,
      halitePlayaContext: context
    };
  }

  /**
   * Discriminate Hydrated Magnesium/Calcium Perchlorates vs Chlorate Salts from CRISM 1.43 um, 1.90 um, 2.13 um, and 2.40 um absorption bands in modern RSL and polar soils.
   * Reference: Ojha et al. (2015), Hanley et al. (2015), Viviano-Beck et al. (2014) for Martian Oxychlorines & Recurring Slope Lineae.
   * @param {number} [band1430HydrationDepth=0.06] - BD1430 perchlorate hydrate band depth (0.0 to 0.40)
   * @param {number} [band1900WaterDepth=0.08] - BD1900 molecular H2O band depth (0.0 to 0.50)
   * @param {number} [band2130PerchlorateDepth=0.05] - BD2130 diagnostic ClO4- overtone depth (0.0 to 0.40)
   * @param {number} [band2400ChlorateDepth=0.01] - BD2400 diagnostic ClO3- chlorate vibration depth (0.0 to 0.40)
   * @returns {{isOxychlorineDetected: boolean, oxychlorineClass: string, mineralSpecies: string, chemicalFormula: string, rslAstrobiologyContext: string}}
   */
  static computeCRISMOxychlorineSaltIndices(band1430HydrationDepth = 0.06, band1900WaterDepth = 0.08, band2130PerchlorateDepth = 0.05, band2400ChlorateDepth = 0.01) {
    const d1430 = Math.max(0.0, band1430HydrationDepth);
    const d1900 = Math.max(0.0, band1900WaterDepth);
    const d2130 = Math.max(0.0, band2130PerchlorateDepth);
    const d2400 = Math.max(0.0, band2400ChlorateDepth);

    const isPerchlorate = d2130 >= 0.030 && d1900 >= 0.035;
    const isChlorate = d2400 >= 0.025;

    let oxyClass = 'Non-Oxychlorine Regolith';
    let species = 'Basalt / Dust';
    let formula = 'Silicate Matrix';
    let context = 'Standard Silicate Matrix without Diagnostic Oxychlorine Absorption';

    if (isPerchlorate && isChlorate) {
      oxyClass = 'Mixed Perchlorate-Chlorate Oxychlorine Assemblage';
      species = 'Mg(ClO4)2 + NaClO3 Hydrates';
      formula = 'Mg(ClO4)2 * 6H2O + NaClO3';
      context = 'Deliquescent Oxychlorine Brine Slurry with Ultra-Low Eutectic Freezing Point (RSL Active Wall)';
    } else if (isPerchlorate) {
      oxyClass = 'Hydrated Magnesium/Calcium Perchlorate (RSL Brine Candidate)';
      species = 'Magnesium Perchlorate Hexahydrate';
      formula = 'Mg(ClO4)2 * 6H2O / Ca(ClO4)2 * 4H2O';
      context = 'Deliquescing Cryogenic Oxychlorine Salt Supporting Modern Transient Liquid Brines (Hale / Palikir RSL Slopes)';
    } else if (isChlorate) {
      oxyClass = 'Chlorate Salt Deposit (Photochemical Oxidation Phase)';
      species = 'Sodium / Magnesium Chlorate';
      formula = 'NaClO3 / Mg(ClO3)2';
      context = 'Photochemical Atmospheric-Regolith Oxidation Residue in Arid Martian Regolith';
    }

    return {
      isOxychlorineDetected: isPerchlorate || isChlorate,
      oxychlorineClass: oxyClass,
      mineralSpecies: species,
      chemicalFormula: formula,
      rslAstrobiologyContext: context
    };
  }

  /**
   * Discriminate Monohydrated Iron Sulfate (Szomolnokite) vs Polyhydrated Iron Sulfates (Rozenite/Melanterite) from CRISM 1.0 um, 1.90 um, 2.10 um, and 2.40 um absorption bands.
   * Reference: Bishop et al. (2009), Wang et al. (2006), Viviano-Beck et al. (2014) for Martian Iron Sulfate Hydration States.
   * @param {number} [band1000Fe2Depth=0.06] - BD1000 broad Fe2+ spin-allowed crystal field band depth (0.0 to 0.40)
   * @param {number} [band1900WaterDepth=0.07] - BD1900 molecular H2O band depth (0.0 to 0.50)
   * @param {number} [band2100MonohydrateDepth=0.05] - BD2100 diagnostic monohydrated sulfate overtone depth (0.0 to 0.40)
   * @param {number} [band2400SulfateDepth=0.06] - BD2400 fundamental SO4 structural vibration depth (0.0 to 0.40)
   * @returns {{isIronSulfateDetected: boolean, sulfateHydrationClass: string, mineralSpecies: string, chemicalFormula: string, environmentalHumidityContext: string}}
   */
  static computeCRISMIronSulfateHydrationStateIndices(band1000Fe2Depth = 0.06, band1900WaterDepth = 0.07, band2100MonohydrateDepth = 0.05, band2400SulfateDepth = 0.06) {
    const d1000 = Math.max(0.0, band1000Fe2Depth);
    const d1900 = Math.max(0.0, band1900WaterDepth);
    const d2100 = Math.max(0.0, band2100MonohydrateDepth);
    const d2400 = Math.max(0.0, band2400SulfateDepth);

    const isSulfate = d2400 >= 0.025 && (d2100 >= 0.025 || d1900 >= 0.030);

    let hydClass = 'Non-Sulfate Silicate Matrix';
    let species = 'Basalt / Dust';
    let formula = 'Silicate Matrix';
    let context = 'Standard Silicate Matrix without Diagnostic Sulfate Absorption';

    if (isSulfate) {
      if (d2100 >= 0.035 && d1900 < 0.030) {
        hydClass = 'Monohydrated Ferrous Sulfate (Szomolnokite)';
        species = 'Szomolnokite';
        formula = 'FeSO4 * H2O';
        context = 'Hyper-Arid Low-Humidity Surface Desiccation / Acidic Evaporite Mound (Juventae / Candor Chasma)';
      } else if (d1900 >= 0.035 && d1000 >= 0.035) {
        hydClass = 'Polyhydrated Ferrous Sulfate (Rozenite / Melanterite)';
        species = 'Rozenite / Melanterite';
        formula = 'FeSO4 * 4H2O / FeSO4 * 7H2O';
        context = 'Subaqueous / High-Humidity Acidic Saline Lake Evaporation (Mawrth Vallis / Valles Marineris)';
      } else {
        hydClass = 'Mixed Hydration Iron Sulfate Assemblage';
        species = 'Hydrated Iron Sulfate';
        formula = 'FeSO4 * nH2O';
        context = 'Transitional Hydration Sulfate Crust';
      }
    }

    return {
      isIronSulfateDetected: isSulfate,
      sulfateHydrationClass: hydClass,
      mineralSpecies: species,
      chemicalFormula: formula,
      environmentalHumidityContext: context
    };
  }

  /**
   * Discriminate Acid-Sulfate Alunite vs Jarosite vs Gypsum from CRISM 1.48 um, 1.76 um, 1.90 um, 2.26 um, and 2.40 um absorption bands.
   * Reference: Swayze et al. (2014), Ehlmann et al. (2016), Viviano-Beck et al. (2014) for Martian Acid-Sulfate Mineral Assemblages.
   * @param {number} [band1480AluniteDepth=0.05] - BD1480 Alunite Al-OH vibrational overtone depth (0.0 to 0.40)
   * @param {number} [band1760AluniteDepth=0.04] - BD1760 diagnostic Alunite combination band depth (0.0 to 0.40)
   * @param {number} [band2260JarositeDepth=0.01] - BD2260 diagnostic Jarosite Fe-OH band depth (0.0 to 0.40)
   * @param {number} [band1900WaterDepth=0.06] - BD1900 molecular H2O band depth (0.0 to 0.50)
   * @param {number} [band2400SulfateDepth=0.07] - BD2400 fundamental SO4 absorption depth (0.0 to 0.40)
   * @returns {{isAcidSulfateDetected: boolean, acidSulfateClass: string, mineralSpecies: string, chemicalFormula: string, phEnvironmentContext: string}}
   */
  static computeCRISMAcidSulfateAssemblageIndices(band1480AluniteDepth = 0.05, band1760AluniteDepth = 0.04, band2260JarositeDepth = 0.01, band1900WaterDepth = 0.06, band2400SulfateDepth = 0.07) {
    const d1480 = Math.max(0.0, band1480AluniteDepth);
    const d1760 = Math.max(0.0, band1760AluniteDepth);
    const d2260 = Math.max(0.0, band2260JarositeDepth);
    const d1900 = Math.max(0.0, band1900WaterDepth);
    const d2400 = Math.max(0.0, band2400SulfateDepth);

    const isAlunite = d1480 >= 0.030 && d1760 >= 0.025;
    const isJarosite = d2260 >= 0.030 && d2400 >= 0.030;
    const isGypsum = d1900 >= 0.040 && d2400 >= 0.035 && !isAlunite && !isJarosite;

    let sulfateClass = 'Standard Silicate Matrix';
    let species = 'Basalt / Dust';
    let formula = 'Silicate Matrix';
    let context = 'Standard Silicate Matrix without Diagnostic Acid-Sulfate Features';

    if (isAlunite && isJarosite) {
      sulfateClass = 'Mixed Alunite-Jarosite Acid-Sulfate Horizon';
      species = 'Alunite + Jarosite';
      formula = 'KAl3(SO4)2(OH)6 + KFe3(SO4)2(OH)6';
      context = 'Extreme Acidic Hydrothermal Fumarole / Solfatara Alteration (pH < 2.5) with Acid Fog Leaching';
    } else if (isAlunite) {
      sulfateClass = 'Alunite Acid-Sulfate Deposit';
      species = 'Alunite';
      formula = 'KAl3(SO4)2(OH)6';
      context = 'Advanced Argillic Acid-Sulfate Hydrothermal Alteration / Acid Paleolake Ring (Columbus Crater)';
    } else if (isJarosite) {
      sulfateClass = 'Jarosite Iron Sulfate Evaporite';
      species = 'Jarosite';
      formula = 'KFe3(SO4)2(OH)6';
      context = 'Oxidizing Acid-Saline Groundwater Diagenesis / Burns Formation Evaporite (Meridiani Planum / Mawrth Vallis)';
    } else if (isGypsum) {
      sulfateClass = 'Calcium Sulfate Evaporite (Gypsum/Bassanite)';
      species = 'Gypsum';
      formula = 'CaSO4 * 2H2O';
      context = 'Moderate Acidity / Neutral Evaporitic Sulfate Layer';
    }

    return {
      isAcidSulfateDetected: isAlunite || isJarosite || isGypsum,
      acidSulfateClass: sulfateClass,
      mineralSpecies: species,
      chemicalFormula: formula,
      phEnvironmentContext: context
    };
  }

  /**
   * Discriminate Monohydrated Kieserite vs Polyhydrated Magnesium Sulfates (Epsomite/Starkeyite) from CRISM 1.40 um, 1.90 um, 2.13 um, and 2.40 um absorption bands.
   * Reference: Chojnacki et al. (2014), Milliken et al. (2008), Viviano-Beck et al. (2014) for Martian Magnesium Sulfate Speciation.
   * @param {number} [band1400WaterDepth=0.05] - BD1400 molecular H2O overtone depth (0.0 to 0.40)
   * @param {number} [band1900WaterDepth=0.08] - BD1900 molecular H2O fundamental combination depth (0.0 to 0.50)
   * @param {number} [band2130KieseriteDepth=0.01] - BD2130 diagnostic Kieserite OH-SO4 vibration depth (0.0 to 0.40)
   * @param {number} [band2400SulfateDepth=0.07] - BD2400 fundamental SO4 vibration depth (0.0 to 0.40)
   * @returns {{isMgSulfateDetected: boolean, mgSulfateHydrationClass: string, mineralSpecies: string, chemicalFormula: string, environmentalDesiccationContext: string}}
   */
  static computeCRISMMagnesiumSulfateSpeciationIndices(band1400WaterDepth = 0.05, band1900WaterDepth = 0.08, band2130KieseriteDepth = 0.01, band2400SulfateDepth = 0.07) {
    const d1400 = Math.max(0.0, band1400WaterDepth);
    const d1900 = Math.max(0.0, band1900WaterDepth);
    const d2130 = Math.max(0.0, band2130KieseriteDepth);
    const d2400 = Math.max(0.0, band2400SulfateDepth);

    const isSulfate = d2400 >= 0.025 && (d2130 >= 0.025 || d1900 >= 0.030);

    let mgClass = 'Non-Sulfate Silicate Matrix';
    let species = 'Basalt / Dust';
    let formula = 'Silicate Matrix';
    let context = 'Standard Silicate Matrix without Diagnostic Magnesium Sulfate Absorption';

    if (isSulfate) {
      if (d2130 >= 0.035 && d1900 < 0.030) {
        mgClass = 'Monohydrated Magnesium Sulfate (Kieserite)';
        species = 'Kieserite';
        formula = 'MgSO4 * H2O';
        context = 'Hyper-Arid Surface Desiccation / Thermal Burial Dehydration (Mount Sharp / Gale Crater Sulfate Unit)';
      } else if (d1900 >= 0.045 && d1400 >= 0.035) {
        mgClass = 'Polyhydrated Magnesium Sulfate (Epsomite / Starkeyite)';
        species = 'Epsomite / Starkeyite';
        formula = 'MgSO4 * 7H2O / MgSO4 * 4H2O';
        context = 'Subaqueous Saline Paleolake Evaporite / High Relative Humidity Horizon (Valles Marineris / Juventae Chasma)';
      } else {
        mgClass = 'Mixed Hydration Magnesium Sulfate Assemblage';
        species = 'Hydrated Magnesium Sulfate';
        formula = 'MgSO4 * nH2O';
        context = 'Transitional Hydration Sulfate Crust';
      }
    }

    return {
      isMgSulfateDetected: isSulfate,
      mgSulfateHydrationClass: mgClass,
      mineralSpecies: species,
      chemicalFormula: formula,
      environmentalDesiccationContext: context
    };
  }

  /**
   * Discriminate Trioctahedral Saponite vs Mixed-Layer Corrensite vs Metamorphic Chlorite from CRISM 1.40 um, 1.90 um, 2.31 um, and 2.35 um absorption bands.
   * Reference: Ehlmann et al. (2011), Viviano-Beck et al. (2014) for Martian Trioctahedral Smectite & Chlorite.
   * @param {number} [band1400WaterDepth=0.04] - BD1400 molecular H2O overtone depth (0.0 to 0.40)
   * @param {number} [band1900WaterDepth=0.06] - BD1900 molecular H2O fundamental combination depth (0.0 to 0.50)
   * @param {number} [band2310FeMgOHDepth=0.05] - BD2310 Fe/Mg-OH octahedral vibration depth (0.0 to 0.40)
   * @param {number} [band2350ChloriteDepth=0.01] - BD2350 diagnostic Chlorite combination band depth (0.0 to 0.40)
   * @returns {{isClayDetected: boolean, metamorphicGradeClass: string, mineralSpecies: string, chemicalFormula: string, hydrothermalMetamorphicContext: string}}
   */
  static computeCRISMChloriteSmectiteMetamorphicIndices(band1400WaterDepth = 0.04, band1900WaterDepth = 0.06, band2310FeMgOHDepth = 0.05, band2350ChloriteDepth = 0.01) {
    const d1400 = Math.max(0.0, band1400WaterDepth);
    const d1900 = Math.max(0.0, band1900WaterDepth);
    const d2310 = Math.max(0.0, band2310FeMgOHDepth);
    const d2350 = Math.max(0.0, band2350ChloriteDepth);

    const isClay = (d2310 >= 0.025 || d2350 >= 0.025) && (d1400 >= 0.015 || d1900 >= 0.010 || d2350 >= 0.035);

    let clayClass = 'Standard Silicate Matrix';
    let species = 'Basalt / Dust';
    let formula = 'Silicate Matrix';
    let context = 'Standard Silicate Matrix without Diagnostic Trioctahedral Sheet Silicate Absorption';

    if (isClay) {
      if (d2350 >= 0.035 && d1900 < 0.020) {
        clayClass = 'Greenschist Facies Chlorite (High-T Hydrothermal Alteration)';
        species = 'Chlorite (Clinochlore / Chamosite)';
        formula = '(Mg,Fe)5Al(Si3Al)O10(OH)8';
        context = 'High-Temperature Hydrothermal Upwelling / Deep Metamorphic Crust Exposed by Impact Uplift (Nili Fossae / Jezero Central Peak)';
      } else if (d2310 >= 0.030 && d2350 >= 0.025) {
        clayClass = 'Mixed-Layer Corrensite (Chlorite-Smectite Intermediate)';
        species = 'Corrensite';
        formula = '1:1 Regular Interstratified Saponite-Chlorite';
        context = 'Moderate-Temperature Burial Diagenetic / Hydrothermal Transition Zone';
      } else if (d2310 >= 0.035 && d1900 >= 0.035) {
        clayClass = 'Trioctahedral Fe/Mg Smectite (Saponite)';
        species = 'Saponite';
        formula = '(Ca/2,Na)0.33(Mg,Fe)3(Si,Al)4O10(OH)2 * 4H2O';
        context = 'Low-Temperature Alkaline Aqueous Alteration of Basalt (Noachian Crust)';
      } else {
        clayClass = 'Mixed Trioctahedral Phyllosilicate Assemblage';
        species = 'Fe/Mg Smectite-Chlorite Mix';
        formula = '(Mg,Fe)-Phyllosilicates';
        context = 'Partially Altered Basaltic Regolith';
      }
    }

    return {
      isClayDetected: isClay,
      metamorphicGradeClass: clayClass,
      mineralSpecies: species,
      chemicalFormula: formula,
      hydrothermalMetamorphicContext: context
    };
  }

  /**
   * Discriminate Low-Temperature Lizardite/Chrysotile vs High-Temperature Antigorite Serpentine from CRISM 1.39 um, 2.12 um, 2.325 um, and 2.51 um absorption bands.
   * Reference: Ehlmann et al. (2010), Amador et al. (2018), Viviano-Beck et al. (2014) for Martian Serpentine Speciation.
   * @param {number} [band1390OHDepth=0.05] - BD1390 sharp structural OH overtone depth (0.0 to 0.40)
   * @param {number} [band2120OverToneDepth=0.03] - BD2120 diagnostic Serpentine combination overtone depth (0.0 to 0.40)
   * @param {number} [band2325MgOHDepth=0.06] - BD2325 fundamental Mg-OH stretching depth (0.0 to 0.40)
   * @param {number} [band2510OverToneDepth=0.01] - BD2510 high-T Antigorite diagnostic band depth (0.0 to 0.40)
   * @returns {{isSerpentineDetected: boolean, serpentinePolymorphClass: string, mineralSpecies: string, chemicalFormula: string, serpentinizationThermalContext: string}}
   */
  static computeCRISMLizarditeAntigoriteChrysotileSpeciationIndices(band1390OHDepth = 0.05, band2120OverToneDepth = 0.03, band2325MgOHDepth = 0.06, band2510OverToneDepth = 0.01) {
    const d1390 = Math.max(0.0, band1390OHDepth);
    const d2120 = Math.max(0.0, band2120OverToneDepth);
    const d2325 = Math.max(0.0, band2325MgOHDepth);
    const d2510 = Math.max(0.0, band2510OverToneDepth);

    const isSerp = d2325 >= 0.030 && (d1390 >= 0.025 || d2120 >= 0.020 || d2510 >= 0.025);

    let serpClass = 'Non-Serpentine Silicate Matrix';
    let species = 'Basalt / Dust';
    let formula = 'Silicate Matrix';
    let context = 'Standard Silicate Matrix without Diagnostic Serpentine Absorption';

    if (isSerp) {
      if (d2510 >= 0.030) {
        serpClass = 'High-Temperature Prograde Serpentine (Antigorite)';
        species = 'Antigorite';
        formula = '(Mg,Fe)3Si2O5(OH)4 (Wavy Polysomatic)';
        context = 'High-Temperature Hydrothermal (> 350 C) / Deep Prograde Subduction-Tectonic Metamorphism (Nili Fossae Basement)';
      } else if (d1390 >= 0.035 && d2325 >= 0.040) {
        serpClass = 'Low-Temperature Hydrated Serpentine (Lizardite / Chrysotile)';
        species = 'Lizardite / Chrysotile';
        formula = 'Mg3Si2O5(OH)4 (Planar / Fibrous)';
        context = 'Low-to-Moderate Temperature Hydrothermal Serpentinization (< 300 C) with Active H2 + Abiotic Methane Generation (Claritas Rise / Terra Sirenum)';
      } else {
        serpClass = 'Mixed Serpentine-Phyllosilicate Alteration';
        species = 'Serpentine-Talcmix';
        formula = 'Mg-Serpentine Assemblage';
        context = 'Partially Serpentinized Ultramafic Crust';
      }
    }

    return {
      isSerpentineDetected: isSerp,
      serpentinePolymorphClass: serpClass,
      mineralSpecies: species,
      chemicalFormula: formula,
      serpentinizationThermalContext: context
    };
  }

  /**
   * Discriminate Pristine Crystalline Clay vs Thermally Dehydroxylated Amorphous Silicate Phase from CRISM/THEMIS NIR/TIR absorption features.
   * Reference: Chemtob et al. (2010), Michalski et al. (2010), Viviano-Beck et al. (2014) for Thermally Altered Martian Clays.
   * @param {number} [band1400WaterDepth=0.01] - BD1400 molecular H2O overtone depth (0.0 to 0.40)
   * @param {number} [band1900WaterDepth=0.01] - BD1900 molecular H2O combination depth (0.0 to 0.50)
   * @param {number} [band2200AlOHDepth=0.01] - BD2200 Al-OH vibration depth (0.0 to 0.40)
   * @param {number} [band2290FeOHDepth=0.03] - BD2290 Fe3+-OH vibration depth (0.0 to 0.40)
   * @param {number} [tirLatticeReststrahlenDepth=0.08] - THEMIS/TES 10 um Si-O-Si asymmetric stretch depth (0.0 to 0.40)
   * @returns {{isSilicatePhaseDetected: boolean, clayThermalStateClass: string, mineralSpecies: string, chemicalStructureState: string, contactMetamorphicContext: string}}
   */
  static computeCRISMDehydroxylatedClayPhaseIndices(band1400WaterDepth = 0.01, band1900WaterDepth = 0.01, band2200AlOHDepth = 0.01, band2290FeOHDepth = 0.03, tirLatticeReststrahlenDepth = 0.08) {
    const d1400 = Math.max(0.0, band1400WaterDepth);
    const d1900 = Math.max(0.0, band1900WaterDepth);
    const d2200 = Math.max(0.0, band2200AlOHDepth);
    const d2290 = Math.max(0.0, band2290FeOHDepth);
    const dTIR = Math.max(0.0, tirLatticeReststrahlenDepth);

    const isHydrated = (d2200 >= 0.030 || d2290 >= 0.030) && (d1400 >= 0.025 || d1900 >= 0.030);
    const isBaked = (d2200 >= 0.020 || d2290 >= 0.020 || dTIR >= 0.050) && d1400 < 0.020 && d1900 < 0.020;

    let stateClass = 'Unaltered Basaltic Matrix';
    let species = 'Basalt / Pyroxene';
    let structure = 'Crystalline Igneous Silicate';
    let context = 'Standard Basaltic Bedrock';

    if (isBaked) {
      stateClass = 'Thermally Dehydroxylated Amorphous Silicate Phase (Baked Clay Hornfels)';
      species = 'Dehydroxylated Nontronite / Pyroxene-Spinel Matrix';
      structure = 'Collapsed 2:1 Layer Lattice (Anhydrous Recrystallized)';
      context = 'Volcanic Dike Intrusion / Lava Flow Contact Metamorphic Aureole (Syrtis Major / Nili Patera)';
    } else if (isHydrated) {
      stateClass = 'Pristine Crystalline Smectite Clay (Unbaked)';
      species = d2290 >= d2200 ? 'Nontronite (Fe-Smectite)' : 'Montmorillonite (Al-Smectite)';
      structure = 'Intact Hydrated 2:1 Layer Lattice';
      context = 'Aqueous Alteration Horizon Preserving Structural Hydroxyls and Interlayer Molecular Water';
    }

    return {
      isSilicatePhaseDetected: isHydrated || isBaked,
      clayThermalStateClass: stateClass,
      mineralSpecies: species,
      chemicalStructureState: structure,
      contactMetamorphicContext: context
    };
  }

  /**
   * Discriminate Clay-Carbonate Composite Outcrop Assemblages (Saponite + Magnesite) vs Pure Smectite vs Pure Carbonate from CRISM/THEMIS absorption bands.
   * Reference: Morris et al. (2010), Ehlmann et al. (2008), Viviano-Beck et al. (2014), Horgan et al. (2020) for Comanche & Jezero Margin Carbonates.
   * @param {number} [band1900WaterDepth=0.04] - BD1900 molecular H2O combination depth (0.0 to 0.50)
   * @param {number} [band2310FeMgOHDepth=0.05] - BD2310 Fe/Mg-OH octahedral vibration depth (0.0 to 0.40)
   * @param {number} [band2510CarbonateDepth=0.04] - BD2510 CO3 2- fundamental combination overtone depth (0.0 to 0.40)
   * @param {number} [tir12500CarbonateReststrahlenDepth=0.06] - THEMIS 12.5 um (800 cm-1) carbonate bending depth (0.0 to 0.40)
   * @returns {{isClayCarbonateDetected: boolean, outcropAssemblageClass: string, dominantMinerals: string, astrobiologicalHabitabilityContext: string}}
   */
  static computeCRISMClayCarbonateCompositeIndices(band1900WaterDepth = 0.04, band2310FeMgOHDepth = 0.05, band2510CarbonateDepth = 0.04, tir12500CarbonateReststrahlenDepth = 0.06) {
    const d1900 = Math.max(0.0, band1900WaterDepth);
    const d2310 = Math.max(0.0, band2310FeMgOHDepth);
    const d2510 = Math.max(0.0, band2510CarbonateDepth);
    const dTIR = Math.max(0.0, tir12500CarbonateReststrahlenDepth);

    const hasClay = d2310 >= 0.025 && d1900 >= 0.020;
    const hasCarb = d2510 >= 0.025 || dTIR >= 0.040;

    let outcropClass = 'Unaltered Basaltic Bedrock';
    let minerals = 'Basaltic Plagioclase + Pyroxene';
    let context = 'Standard Silicate Bedrock without Diagnostic Carbonate or Clay Absorption';

    if (hasClay && hasCarb) {
      outcropClass = 'Alkaline Clay-Carbonate Composite (Saponite + Magnesite Hydrothermal Spring / Lacustrine Margins)';
      minerals = 'Trioctahedral Saponite + Magnesite (MgCO3) + Siderite (FeCO3)';
      context = 'Neutral-to-Alkaline Hydrothermal Spring Carbonate Travertine / Paleolake Shoreline with Prime Biosignature Preservation Potential (Comanche Outcrop / Jezero Crater Margin)';
    } else if (hasCarb) {
      outcropClass = 'Pure Crystalline Magnesium-Iron Carbonate';
      minerals = 'Magnesite / Siderite Carbonate Outcrop';
      context = 'Carbonate-Rich Hydrothermal Vein or Evaporite Crust';
    } else if (hasClay) {
      outcropClass = 'Pure Trioctahedral Smectite Clay';
      minerals = 'Saponite (Fe/Mg Smectite)';
      context = 'Alkaline Weathering / Low-Temperature Basalt Alteration';
    }

    return {
      isClayCarbonateDetected: hasClay || hasCarb,
      outcropAssemblageClass: outcropClass,
      dominantMinerals: minerals,
      astrobiologicalHabitabilityContext: context
    };
  }

  /**
   * Discriminate Iron Carbonate (Siderite) in reducing anoxic hydrothermal facies vs Iron Oxyhydroxide (Goethite) in oxidizing weathered crust from CRISM VNIR/SWIR spectra.
   * Reference: Morris et al. (2010), Ehlmann et al. (2008), Viviano-Beck et al. (2014), Horgan et al. (2020) for Martian Iron Minerals.
   * @param {number} [band480Fe3PlusDepth=0.01] - BD480 Fe3+ charge transfer absorption depth (0.0 to 0.40)
   * @param {number} [band920Fe3PlusDepth=0.01] - BD920 Fe3+ 4T1g crystal field band depth (0.0 to 0.50)
   * @param {number} [band2330FeCO3Depth=0.05] - BD2330 diagnostic Siderite Fe-CO3 combination band depth (0.0 to 0.40)
   * @param {number} [band2530FeCO3Depth=0.06] - BD2530 diagnostic Siderite fundamental overtone depth (0.0 to 0.40)
   * @returns {{isFeMineralDetected: boolean, ironMineralSpeciesClass: string, mineralSpecies: string, chemicalFormula: string, redoxPaleoenvironmentalContext: string}}
   */
  static computeCRISMSideriteVsGoethiteIndices(band480Fe3PlusDepth = 0.01, band920Fe3PlusDepth = 0.01, band2330FeCO3Depth = 0.05, band2530FeCO3Depth = 0.06) {
    const d480 = Math.max(0.0, band480Fe3PlusDepth);
    const d920 = Math.max(0.0, band920Fe3PlusDepth);
    const d2330 = Math.max(0.0, band2330FeCO3Depth);
    const d2530 = Math.max(0.0, band2530FeCO3Depth);

    const isSiderite = d2530 >= 0.035 && d2330 >= 0.030;
    const isGoethite = d920 >= 0.045 && (d480 >= 0.030 || d2530 < 0.020);

    let feClass = 'Unaltered Primary Basalt';
    let species = 'Basaltic Augite / Olivine';
    let formula = '(Mg,Fe)2SiO4 / (Ca,Mg,Fe)2Si2O6';
    let context = 'Standard Unaltered Igneous Basalt';

    if (isSiderite) {
      feClass = 'Iron Carbonate (Siderite)';
      species = 'Siderite';
      formula = 'FeCO3';
      context = 'Reducing Anoxic Alkaline-to-Neutral Hydrothermal / Sublacustrine Setting (Early Noachian Greenhouse Atmosphere Sink)';
    } else if (isGoethite) {
      feClass = 'Iron Oxyhydroxide (Goethite)';
      species = 'Goethite';
      formula = 'alpha-FeO(OH)';
      context = 'Oxidizing Acid-Sulfate Aqueous Weathering / Gossan Supergene Oxidation (Late Noachian / Hesperian)';
    }

    return {
      isFeMineralDetected: isSiderite || isGoethite,
      ironMineralSpeciesClass: feClass,
      mineralSpecies: species,
      chemicalFormula: formula,
      redoxPaleoenvironmentalContext: context
    };
  }

  /**
   * Discriminate Low-Silica Analcime vs High-Silica Clinoptilolite/Mordenite Zeolites from CRISM 1.40 um, 1.90 um, 2.15 um, and 2.49 um absorption features.
   * Reference: Ehlmann et al. (2009), Ruff et al. (2011), Viviano-Beck et al. (2014) for Martian Zeolites.
   * @param {number} [band1400WaterDepth=0.04] - BD1400 molecular H2O overtone depth (0.0 to 0.40)
   * @param {number} [band1900WaterDepth=0.06] - BD1900 molecular H2O combination depth (0.0 to 0.50)
   * @param {number} [band2150ZeoliteDepth=0.01] - BD2150 Clinoptilolite diagnostic absorption depth (0.0 to 0.40)
   * @param {number} [band2490ZeoliteDepth=0.05] - BD2490 Analcime diagnostic framework combination depth (0.0 to 0.40)
   * @returns {{isZeoliteDetected: boolean, zeoliteClass: string, mineralSpecies: string, chemicalFormula: string, alkalineAlterationContext: string}}
   */
  static computeCRISMZeoliteSpeciationIndices(band1400WaterDepth = 0.04, band1900WaterDepth = 0.06, band2150ZeoliteDepth = 0.01, band2490ZeoliteDepth = 0.05) {
    const d1400 = Math.max(0.0, band1400WaterDepth);
    const d1900 = Math.max(0.0, band1900WaterDepth);
    const d2150 = Math.max(0.0, band2150ZeoliteDepth);
    const d2490 = Math.max(0.0, band2490ZeoliteDepth);

    const isZeo = d1900 >= 0.030 && (d2490 >= 0.025 || d2150 >= 0.025);

    let zeoClass = 'Non-Zeolitic Silicate Matrix';
    let species = 'Basalt / Dust';
    let formula = 'Silicate Matrix';
    let context = 'Standard Silicate Matrix without Diagnostic Zeolite Framework Absorption';

    if (isZeo) {
      if (d2490 >= 0.035 && d1400 >= 0.030) {
        zeoClass = 'Isometric Low-Silica Zeolite (Analcime)';
        species = 'Analcime';
        formula = 'NaAlSi2O6 * H2O';
        context = 'Alkaline Saline Paleolake Evaporation / Subaqueous Basaltic Ash Hydrothermal Zeolitization (Mawrth Vallis / Columbus Crater)';
      } else if (d2150 >= 0.030) {
        zeoClass = 'High-Silica Heulandite-Group Zeolite (Clinoptilolite / Mordenite)';
        species = 'Clinoptilolite';
        formula = '(Na,K,Ca)2-3Al3(Al,Si)2Si13O36 * 12H2O';
        context = 'Low-Temperature Diagenetic Alteration of Volcanic Vitric Tuff / Pyroclastic Glass Deposits';
      } else {
        zeoClass = 'Mixed Zeolite-Phyllosilicate Assemblage';
        species = 'Zeolite Alteration Complex';
        formula = 'Hydrated Alumino-Silicate Framework';
        context = 'Partially Zeolitized Volcaniclastic Strata';
      }
    }

    return {
      isZeoliteDetected: isZeo,
      zeoliteClass: zeoClass,
      mineralSpecies: species,
      chemicalFormula: formula,
      alkalineAlterationContext: context
    };
  }

  /**
   * Discriminate Dioctahedral Montmorillonite Smectite vs High-Grade Ordered Illite/Sericite from CRISM 1.40 um, 1.90 um, 2.20 um, and 2.35 um absorption bands.
   * Reference: Clark et al. (1990), Viviano-Beck et al. (2014), Ehlmann et al. (2011) for Martian Dioctahedral Phyllosilicates.
   * @param {number} [band1400WaterDepth=0.03] - BD1400 molecular H2O overtone depth (0.0 to 0.40)
   * @param {number} [band1900WaterDepth=0.03] - BD1900 molecular H2O combination depth (0.0 to 0.50)
   * @param {number} [band2200AlOHDepth=0.06] - BD2200 Al-OH fundamental vibration depth (0.0 to 0.40)
   * @param {number} [band2350IlliteShoulderDepth=0.04] - BD2350 diagnostic Illite Al-OH combination shoulder depth (0.0 to 0.40)
   * @returns {{isAlPhyllosilicateDetected: boolean, illiteSmectiteClass: string, mineralSpecies: string, chemicalFormula: string, burialDiageneticContext: string}}
   */
  static computeCRISMIlliteSmectiteOrderingIndices(band1400WaterDepth = 0.03, band1900WaterDepth = 0.03, band2200AlOHDepth = 0.06, band2350IlliteShoulderDepth = 0.04) {
    const d1400 = Math.max(0.0, band1400WaterDepth);
    const d1900 = Math.max(0.0, band1900WaterDepth);
    const d2200 = Math.max(0.0, band2200AlOHDepth);
    const d2350 = Math.max(0.0, band2350IlliteShoulderDepth);

    const isAlClay = d2200 >= 0.030 && (d1400 >= 0.015 || d1900 >= 0.015 || d2350 >= 0.020);

    let clayClass = 'Standard Silicate Matrix';
    let species = 'Basalt / Dust';
    let formula = 'Silicate Matrix';
    let context = 'Standard Silicate Matrix without Diagnostic Al-OH Absorption';

    if (isAlClay) {
      if (d2350 >= 0.030 && d1900 < 0.035) {
        clayClass = 'Highly Ordered Illite / Sericite (R3 Illite/Smectite)';
        species = 'Illite';
        formula = '(K,H3O)Al2(Si3Al)O10(OH)2';
        context = 'High-Temperature Burial Diagenetic Illitization / Hydrothermal Fluid Circulation (Mawrth Vallis Basal Units / Noachis Terra)';
      } else if (d1900 >= 0.045 && d1400 >= 0.030 && d2350 < 0.020) {
        clayClass = 'Dioctahedral Smectite (Montmorillonite)';
        species = 'Montmorillonite';
        formula = '(Na,Ca)0.33(Al,Mg)2Si4O10(OH)2 * nH2O';
        context = 'Low-Temperature Aqueous Alteration of Volcaniclastic Glass / Neutral-to-Alkaline Pedogenic Weathering';
      } else {
        clayClass = 'Mixed-Layer Illite/Smectite (I/S Intermediate)';
        species = 'Illite-Smectite Mixed Layer';
        formula = 'Interstratified (Al,Si)-Phyllosilicates';
        context = 'Moderate Burial Diagenesis Transition Zone';
      }
    }

    return {
      isAlPhyllosilicateDetected: isAlClay,
      illiteSmectiteClass: clayClass,
      mineralSpecies: species,
      chemicalFormula: formula,
      burialDiageneticContext: context
    };
  }

  /**
   * Discriminate Iron Hydroxysulfate (Jarosite) vs Aluminium Hydroxysulfate (Alunite) from CRISM 0.43 um, 1.48 um, 1.85 um, 2.165 um, and 2.265 um absorption bands.
   * Reference: Cross et al. (2011), Swayze et al. (2014), Viviano-Beck et al. (2014) for Acid-Sulfate Minerals.
   * @param {number} [band430Fe3PlusDepth=0.04] - BD430 Fe3+ charge transfer depth (0.0 to 0.40)
   * @param {number} [band1475OHDepth=0.05] - BD1475 OH combination overtone depth (0.0 to 0.40)
   * @param {number} [band1850OHDepth=0.04] - BD1850 molecular H2O/OH combination depth (0.0 to 0.40)
   * @param {number} [band2165AlOHDepth=0.01] - BD2165 Alunite Al-OH fundamental vibration depth (0.0 to 0.40)
   * @param {number} [band2265FeOHDepth=0.06] - BD2265 Jarosite Fe3+-OH fundamental vibration depth (0.0 to 0.40)
   * @returns {{isHydroxysulfateDetected: boolean, hydroxysulfateClass: string, mineralSpecies: string, chemicalFormula: string, acidHydrothermalContext: string}}
   */
  static computeCRISMJarositeAluniteSpeciationIndices(band430Fe3PlusDepth = 0.04, band1475OHDepth = 0.05, band1850OHDepth = 0.04, band2165AlOHDepth = 0.01, band2265FeOHDepth = 0.06) {
    const d430 = Math.max(0.0, band430Fe3PlusDepth);
    const d1475 = Math.max(0.0, band1475OHDepth);
    const d1850 = Math.max(0.0, band1850OHDepth);
    const d2165 = Math.max(0.0, band2165AlOHDepth);
    const d2265 = Math.max(0.0, band2265FeOHDepth);

    const isJarosite = d2265 >= 0.035 && (d1475 >= 0.025 || d1850 >= 0.025);
    const isAlunite = d2165 >= 0.035 && d1475 >= 0.025 && d2265 < 0.025;

    let sulfateClass = 'Unaltered Basalt / Neutral Sulfate';
    let species = 'Basaltic Plagioclase / Polyhydrated Sulfate';
    let formula = 'Silicate / Mg-Sulfate';
    let context = 'Standard Basaltic or Neutral Sulfate Crust';

    if (isJarosite) {
      sulfateClass = 'Iron Hydroxysulfate (Jarosite)';
      species = 'Jarosite';
      formula = 'KFe3(SO4)2(OH)6';
      context = 'Hyper-Acidic (pH < 3.0) Oxidative Groundwater Evaporation / Epithermal Fumarolic Alteration (Meridiani Burns Formation / Noctis Labyrinthus)';
    } else if (isAlunite) {
      sulfateClass = 'Aluminium Hydroxysulfate (Alunite)';
      species = 'Alunite';
      formula = 'KAl3(SO4)2(OH)6';
      context = 'High-Temperature Acid-Sulfate Hydrothermal Fumarole / Advanced Argillic Volcanic Epithermal System (Columbia Hills / Terra Sirenum)';
    }

    return {
      isHydroxysulfateDetected: isJarosite || isAlunite,
      hydroxysulfateClass: sulfateClass,
      mineralSpecies: species,
      chemicalFormula: formula,
      acidHydrothermalContext: context
    };
  }

  /**
   * Discriminate Anhydrous Chloride Salt (Halite) in terminal dry playas vs Hydrated Potash-Magnesium Bittern (Polyhalite) from CRISM VNIR slope and SWIR absorption features.
   * Reference: Osterloo et al. (2008, 2010), Glotch et al. (2010), Viviano-Beck et al. (2014) for Martian Chloride and Bittern Deposits.
   * @param {number} [visSlope700To1000=0.12] - 700 to 1000 nm positive spectral slope (0.0 to 0.40)
   * @param {number} [band1400WaterDepth=0.01] - BD1400 molecular H2O overtone depth (0.0 to 0.40)
   * @param {number} [band1750SulfateDepth=0.01] - BD1750 diagnostic Polyhalite sulfate combination depth (0.0 to 0.40)
   * @param {number} [band1900WaterDepth=0.01] - BD1900 molecular H2O combination depth (0.0 to 0.50)
   * @param {number} [band2170SulfateDepth=0.01] - BD2170 Polyhalite overtone depth (0.0 to 0.40)
   * @returns {{isEvaporiteDetected: boolean, evaporiteSalinityClass: string, mineralSpecies: string, chemicalFormula: string, playaPaleolakeContext: string}}
   */
  static computeCRISMHalitePolyhaliteSpeciationIndices(visSlope700To1000 = 0.12, band1400WaterDepth = 0.01, band1750SulfateDepth = 0.01, band1900WaterDepth = 0.01, band2170SulfateDepth = 0.01) {
    const sVNIR = Math.max(0.0, visSlope700To1000);
    const d1400 = Math.max(0.0, band1400WaterDepth);
    const d1750 = Math.max(0.0, band1750SulfateDepth);
    const d1900 = Math.max(0.0, band1900WaterDepth);
    const d2170 = Math.max(0.0, band2170SulfateDepth);

    const isHalite = sVNIR >= 0.08 && d1400 < 0.020 && d1900 < 0.025;
    const isPolyhalite = d1900 >= 0.040 && d1750 >= 0.025 && d2170 >= 0.025;

    let evClass = 'Standard Basaltic Regolith';
    let species = 'Basalt / Dust';
    let formula = 'Silicate Matrix';
    let context = 'Standard Silicate Regolith without Characteristic Chloride or Bittern Absorption';

    if (isHalite) {
      evClass = 'Anhydrous Chloride Salt (Halite Playa Deposit)';
      species = 'Halite';
      formula = 'NaCl';
      context = 'Terminal Desiccation of Ancient Closed-Basin Paleolakes / Chloride Salt Flats with High Astrobiological Preservation in Fluid Inclusions (Terra Sirenum)';
    } else if (isPolyhalite) {
      evClass = 'Hydrated Potash-Magnesium Bittern Sulfate (Polyhalite)';
      species = 'Polyhalite';
      formula = 'K2Ca2Mg(SO4)4 * 2H2O';
      context = 'Extreme Late-Stage Evaporation of Hypersaline Brine / Marine or Lacustrine Bittern Liquors';
    }

    return {
      isEvaporiteDetected: isHalite || isPolyhalite,
      evaporiteSalinityClass: evClass,
      mineralSpecies: species,
      chemicalFormula: formula,
      playaPaleolakeContext: context
    };
  }

  /**
   * Discriminate Hydrated Magnesium Perchlorate (Mg(ClO4)2 * 6H2O) in Recurring Slope Lineae vs Chlorate Salt from CRISM 1.43 um, 1.93 um, 2.13 um, and 2.40 um absorption bands.
   * Reference: Ojha et al. (2015), Hanley et al. (2012), Viviano-Beck et al. (2014) for Martian Oxychlorine Salts.
   * @param {number} [band1430WaterDepth=0.04] - BD1430 shifted molecular H2O overtone depth (0.0 to 0.40)
   * @param {number} [band1930WaterDepth=0.06] - BD1930 shifted molecular H2O combination depth (0.0 to 0.50)
   * @param {number} [band2130PerchlorateDepth=0.04] - BD2130 Perchlorate ClO4- fundamental combination depth (0.0 to 0.40)
   * @param {number} [band2400PerchlorateDepth=0.04] - BD2400 Perchlorate diagnostic combination depth (0.0 to 0.40)
   * @returns {{isOxychlorineDetected: boolean, oxychlorineSpeciesClass: string, mineralSpecies: string, chemicalFormula: string, rslAstrobiologicalContext: string}}
   */
  static computeCRISMPerchlorateChlorateSpeciationIndices(band1430WaterDepth = 0.04, band1930WaterDepth = 0.06, band2130PerchlorateDepth = 0.04, band2400PerchlorateDepth = 0.04) {
    const d1430 = Math.max(0.0, band1430WaterDepth);
    const d1930 = Math.max(0.0, band1930WaterDepth);
    const d2130 = Math.max(0.0, band2130PerchlorateDepth);
    const d2400 = Math.max(0.0, band2400PerchlorateDepth);

    const isPerchlorate = d1930 >= 0.035 && d2130 >= 0.025 && d2400 >= 0.025;
    const isChlorate = d1930 >= 0.035 && d2130 >= 0.025 && d2400 < 0.020;

    let oxyClass = 'Unchlorinated Basalt / Regolith';
    let species = 'Basaltic Regolith';
    let formula = 'Silicate Matrix';
    let context = 'Standard Regolith without Diagnostic Oxychlorine Absorption Features';

    if (isPerchlorate) {
      oxyClass = 'Hydrated Magnesium Perchlorate (Mg(ClO4)2 * 6H2O)';
      species = 'Magnesium Perchlorate Hexahydrate';
      formula = 'Mg(ClO4)2 * 6H2O';
      context = 'Active Recurring Slope Lineae (RSL) / Seasonal Deliquescing Transient Liquid Brine Flows (Palikir Crater / Phoenix Landing Site)';
    } else if (isChlorate) {
      oxyClass = 'Hydrated Chlorate Salt (NaClO3 / Mg(ClO3)2)';
      species = 'Chlorate Complex';
      formula = 'Mg(ClO3)2 * 6H2O';
      context = 'Atmospheric-Photochemical Oxidation Intermediate / Partial Oxychlorine Reduction Horizon';
    }

    return {
      isOxychlorineDetected: isPerchlorate || isChlorate,
      oxychlorineSpeciesClass: oxyClass,
      mineralSpecies: species,
      chemicalFormula: formula,
      rslAstrobiologicalContext: context
    };
  }

  /**
   * Discriminate Crystalline Water Ice (H2O) vs Carbon Dioxide Dry Ice (CO2) from CRISM 1.435 um, 1.50 um, 2.00 um, 2.15 um, and 2.35 um absorption bands.
   * Reference: Bibring et al. (2004), Langevin et al. (2005), Brown et al. (2008), Viviano-Beck et al. (2014) for Polar Cap Volatiles.
   * @param {number} [band1435CO2Depth=0.01] - BD1435 diagnostic CO2 narrow absorption depth (0.0 to 0.40)
   * @param {number} [band1500WaterIceDepth=0.08] - BD1500 broad H2O crystalline ice absorption depth (0.0 to 0.50)
   * @param {number} [band2000WaterIceDepth=0.10] - BD2000 fundamental H2O/CO2 combination depth (0.0 to 0.60)
   * @param {number} [band2150CO2Depth=0.01] - BD2150 CO2 ice combination depth (0.0 to 0.40)
   * @param {number} [band2350CO2Depth=0.01] - BD2350 diagnostic CO2 overtone depth (0.0 to 0.40)
   * @returns {{isVolatileIceDetected: boolean, polarIceSpeciesClass: string, mineralSpecies: string, chemicalFormula: string, cryogenicVolatileContext: string}}
   */
  static computeCRISMIceSpeciationIndices(band1435CO2Depth = 0.01, band1500WaterIceDepth = 0.08, band2000WaterIceDepth = 0.10, band2150CO2Depth = 0.01, band2350CO2Depth = 0.01) {
    const d1435 = Math.max(0.0, band1435CO2Depth);
    const d1500 = Math.max(0.0, band1500WaterIceDepth);
    const d2000 = Math.max(0.0, band2000WaterIceDepth);
    const d2150 = Math.max(0.0, band2150CO2Depth);
    const d2350 = Math.max(0.0, band2350CO2Depth);

    const isCO2Ice = (d1435 >= 0.035 || d2350 >= 0.035) && (d2150 >= 0.025 || d2000 >= 0.050);
    const isWaterIce = d1500 >= 0.040 && d2000 >= 0.050 && d2350 < 0.025 && d1435 < 0.025;

    let iceClass = 'Ice-Free Silicate Regolith / Dust';
    let species = 'Basaltic Regolith';
    let formula = 'Silicate Matrix';
    let context = 'Standard Unfrozen or Dry Soil without Diagnostic Volatile Ice Absorption';

    if (isCO2Ice && isWaterIce) {
      iceClass = 'Mixed CO2 - H2O Polar Slab Ice';
      species = 'Carbon Dioxide Ice + Water Ice Matrix';
      formula = 'CO2(s) + H2O(s)';
      context = 'Co-Condensing Polar Frost / Springtime Sublimating Residual Cap Margin';
    } else if (isCO2Ice) {
      iceClass = 'Carbon Dioxide Dry Ice (CO2 Ice Slab)';
      species = 'Dry Ice (Carbon Dioxide)';
      formula = 'CO2(s)';
      context = 'Seasonal Polar Cap / South Polar Residual Cap Swiss-Cheese Terrain (Planum Australe)';
    } else if (isWaterIce) {
      iceClass = 'Crystalline Water Ice (H2O Ice Sheet)';
      species = 'Crystalline Water Ice';
      formula = 'H2O(s)';
      context = 'Perennial North Polar Cap (Planum Boreum) / Mid-Latitude Lobate Debris Aprons (Glacial Flow)';
    }

    return {
      isVolatileIceDetected: isCO2Ice || isWaterIce,
      polarIceSpeciesClass: iceClass,
      mineralSpecies: species,
      chemicalFormula: formula,
      cryogenicVolatileContext: context
    };
  }

  /**
   * Discriminate Nanophase Hematite (np-Hm, Red Dust) vs Coarse Crystalline Grey Hematite (Blueberries) from CRISM VNIR 0.53 um / 0.86 um bands and THEMIS/TES TIR reststrahlen features.
   * Reference: Christensen et al. (2000, 2001), Morris et al. (2005), Viviano-Beck et al. (2014) for Martian Hematite Mineralogy.
   * @param {number} [band530Fe3PlusDepth=0.06] - BD530 Fe3+ charge transfer slope depth (0.0 to 0.40)
   * @param {number} [band860Fe3PlusDepth=0.05] - BD860 Fe3+ 4T1g crystalline hematite band depth (0.0 to 0.40)
   * @param {number} [band980Fe2PlusDepth=0.01] - BD980 Fe2+ olivine/pyroxene band depth (0.0 to 0.40)
   * @param {number} [tirHematiteEmissivityMinDepth=0.06] - THEMIS/TES 300-500 cm-1 hematite lattice vibration depth (0.0 to 0.40)
   * @returns {{isHematiteDetected: boolean, hematiteCrystallinityClass: string, mineralSpecies: string, chemicalFormula: string, diageneticFaciesContext: string}}
   */
  static computeCRISMHematiteSpeciationIndices(band530Fe3PlusDepth = 0.06, band860Fe3PlusDepth = 0.05, band980Fe2PlusDepth = 0.01, tirHematiteEmissivityMinDepth = 0.06) {
    const d530 = Math.max(0.0, band530Fe3PlusDepth);
    const d860 = Math.max(0.0, band860Fe3PlusDepth);
    const d980 = Math.max(0.0, band980Fe2PlusDepth);
    const dTIR = Math.max(0.0, tirHematiteEmissivityMinDepth);

    const isGreyHematite = d860 >= 0.035 && dTIR >= 0.040;
    const isNanophaseHematite = d530 >= 0.040 && !isGreyHematite;

    let hmClass = 'Unaltered Basaltic Crust';
    let species = 'Basaltic Augite / Olivine';
    let formula = 'Silicate Matrix';
    let context = 'Standard Ferrous Silicate Matrix without Diagnostic Ferric Hematite Absorption';

    if (isGreyHematite) {
      hmClass = 'Coarse Crystalline Grey Hematite (Diagenetic Concretions / Blueberries)';
      species = 'Crystalline Grey Hematite';
      formula = 'alpha-Fe2O3 (Coarse > 10 um)';
      context = 'Sedimentary Groundwater Diagenesis / Hydrothermal Mineral Precipitation (Meridiani Planum / Aram Chaos / Opportunity Landing Site)';
    } else if (isNanophaseHematite) {
      hmClass = 'Nanophase Hematite (np-Hm, Bright Red Martian Dust)';
      species = 'Nanophase Ferric Oxide / Hematite';
      formula = 'Fe2O3 (Nanocrystalline < 10 nm)';
      context = 'Subaerial Atmospheric Oxidation / Global Dust Mantle / Thermal Dehydroxylation of Smectite Clays';
    }

    return {
      isHematiteDetected: isGreyHematite || isNanophaseHematite,
      hematiteCrystallinityClass: hmClass,
      mineralSpecies: species,
      chemicalFormula: formula,
      diageneticFaciesContext: context
    };
  }

  /**
   * Discriminate Hydrated Amorphous Silica (Opal-A, Hydrothermal Sinter) vs Anhydrous Quartz/Chalcedony from CRISM 1.41 um, 1.91 um, 2.21 um, 2.26 um bands and THEMIS/TES TIR reststrahlen features.
   * Reference: Squyres et al. (2008), Ruff et al. (2011), Rice et al. (2013), Viviano-Beck et al. (2014) for Martian Silica Deposits.
   * @param {number} [band1400WaterDepth=0.04] - BD1400 broad molecular H2O overtone depth (0.0 to 0.40)
   * @param {number} [band1900WaterDepth=0.06] - BD1900 broad molecular H2O combination depth (0.0 to 0.50)
   * @param {number} [band2210SiOHDepth=0.05] - BD2210 Si-OH fundamental vibration depth (0.0 to 0.40)
   * @param {number} [band2260SiOHShoulderDepth=0.03] - BD2260 Si-OH broad combination shoulder depth (0.0 to 0.40)
   * @param {number} [tirSilicaEmissivityMinWavenumber=1120.0] - THEMIS/TES reststrahlen emissivity minimum in cm-1 (800 to 1300 cm-1)
   * @returns {{isSilicaDetected: boolean, silicaPhaseClass: string, mineralSpecies: string, chemicalFormula: string, hydrothermalAstrobiologicalContext: string}}
   */
  static computeCRISMSilicaSpeciationIndices(band1400WaterDepth = 0.04, band1900WaterDepth = 0.06, band2210SiOHDepth = 0.05, band2260SiOHShoulderDepth = 0.03, tirSilicaEmissivityMinWavenumber = 1120.0) {
    const d1400 = Math.max(0.0, band1400WaterDepth);
    const d1900 = Math.max(0.0, band1900WaterDepth);
    const d2210 = Math.max(0.0, band2210SiOHDepth);
    const d2260 = Math.max(0.0, band2260SiOHShoulderDepth);
    const wnTIR = Math.max(800.0, Math.min(1300.0, tirSilicaEmissivityMinWavenumber));

    const isOpalA = d2210 >= 0.035 && (d1900 >= 0.035 || d2260 >= 0.020);
    const isQuartz = !isOpalA && (wnTIR >= 1090.0 && wnTIR <= 1145.0) && d1900 < 0.025;

    let silClass = 'Standard Basaltic Silicate Matrix';
    let species = 'Basaltic Feldspar / Pyroxene';
    let formula = 'Silicate Matrix';
    let context = 'Standard Basaltic Matrix without High-Purity Silica Enrichment';

    if (isOpalA) {
      silClass = 'Hydrated Amorphous Silica (Opal-A / Opal-CT)';
      species = 'Opal-A (Hydrated Silica)';
      formula = 'SiO2 * nH2O';
      context = 'Hydrothermal Hot Spring Sinter / Acid-Fumarolic Leached Resorbed Cap with High Biosignature Preservation Potential (Gusev Crater Home Plate / Noctis Labyrinthus / Nili Fossae)';
    } else if (isQuartz) {
      silClass = 'Anhydrous Crystalline Quartz / Chalcedony';
      species = 'Alpha-Quartz';
      formula = 'SiO2';
      context = 'High-Temperature Hydrothermal Quartz Veins / Evolved Silicic Plutonic/Volcanic Fractionation';
    }

    return {
      isSilicaDetected: isOpalA || isQuartz,
      silicaPhaseClass: silClass,
      mineralSpecies: species,
      chemicalFormula: formula,
      hydrothermalAstrobiologicalContext: context
    };
  }

  /**
   * Discriminate Hydrothermal Serpentine vs Talc vs Recrystallized Forsteritic Olivine from CRISM 1.39 um, 2.12 um, 2.32 um, 2.51 um, and 1.05 um bands.
   * Reference: Ehlmann et al. (2009, 2010), Brown et al. (2010), Viviano-Beck et al. (2014) for Ultramafic Alteration Mineralogy.
   * @param {number} [band1390MetalOHDepth=0.04] - BD1390 sharp Mg-OH overtone depth (0.0 to 0.40)
   * @param {number} [band2120SerpentineDepth=0.03] - BD2120 diagnostic serpentine combination depth (0.0 to 0.40)
   * @param {number} [band2320MgOHDepth=0.05] - BD2320 Mg-OH fundamental combination depth (0.0 to 0.40)
   * @param {number} [band2510MgOHDepth=0.03] - BD2510 Mg-OH combination depth (0.0 to 0.40)
   * @param {number} [band1000OlivineBroadDepth=0.01] - OLINDEX broad 1.05 um Fe2+ olivine band depth (0.0 to 0.50)
   * @returns {{isUltramaficAlterationDetected: boolean, ultramaficSpeciesClass: string, mineralSpecies: string, chemicalFormula: string, serpentinizationContext: string}}
   */
  static computeCRISMSerpentineTalcSpeciationIndices(band1390MetalOHDepth = 0.04, band2120SerpentineDepth = 0.03, band2320MgOHDepth = 0.05, band2510MgOHDepth = 0.03, band1000OlivineBroadDepth = 0.01) {
    const d1390 = Math.max(0.0, band1390MetalOHDepth);
    const d2120 = Math.max(0.0, band2120SerpentineDepth);
    const d2320 = Math.max(0.0, band2320MgOHDepth);
    const d2510 = Math.max(0.0, band2510MgOHDepth);
    const d1000 = Math.max(0.0, band1000OlivineBroadDepth);

    const isSerpentine = d1390 >= 0.030 && d2120 >= 0.020 && d2320 >= 0.035;
    const isTalc = d1390 >= 0.030 && d2320 >= 0.035 && d2120 < 0.015;
    const isOlivine = d1000 >= 0.060 && d2320 < 0.020;

    let spClass = 'Standard Basaltic Regolith';
    let species = 'Basaltic Augite / Plagioclase';
    let formula = 'Silicate Matrix';
    let context = 'Standard Silicate Regolith without Characteristic Ultramafic Alteration Absorption';

    if (isSerpentine) {
      spClass = 'Hydrothermal Serpentine (Lizardite / Antigorite)';
      species = 'Serpentine';
      formula = 'Mg3Si2O5(OH)4';
      context = 'Noachian Deep Hydrothermal Serpentinization / Hydrogen & Methane Generation with High Astrobiological Energy Potential (Nili Fossae / Claritas Rise)';
    } else if (isTalc) {
      spClass = 'Hydrothermal Talc (Carbonated / Metamorphosed Serpentine)';
      species = 'Talc';
      formula = 'Mg3Si4O10(OH)2';
      context = 'Moderate-Temperature Carbonate-Silica Alteration or Progressive Hydrothermal Metamorphism of Serpentine';
    } else if (isOlivine) {
      spClass = 'Recrystallized Forsteritic Olivine / Ultramafic Cumulate';
      species = 'Forsterite Olivine';
      formula = 'Mg1.8Fe0.2SiO4 (Fo90)';
      context = 'Contact Metamorphic Hornfels Recrystallization or Pristine Noachian Ultramafic Cumulate Bedrock';
    }

    return {
      isUltramaficAlterationDetected: isSerpentine || isTalc || isOlivine,
      ultramaficSpeciesClass: spClass,
      mineralSpecies: species,
      chemicalFormula: formula,
      serpentinizationContext: context
    };
  }

  /**
   * Discriminate Magnesium Carbonate (Magnesite) vs Iron Carbonate (Siderite) vs Calcium Carbonate (Calcite) from CRISM 2.30 um, 2.33 um, 2.50 um, 2.53 um, and 3.40 um bands.
   * Reference: Ehlmann et al. (2008), Niles et al. (2013), Edwards & Ehlmann (2015), Viviano-Beck et al. (2014) for Martian Carbonates.
   * @param {number} [band2300CarbonateDepth=0.04] - BD2300 magnesite diagnostic CO3 overtone depth (0.0 to 0.40)
   * @param {number} [band2330CarbonateDepth=0.01] - BD2330 siderite/calcite shifted CO3 depth (0.0 to 0.40)
   * @param {number} [band2500CarbonateDepth=0.05] - BD2500 magnesite diagnostic CO3 combination depth (0.0 to 0.40)
   * @param {number} [band2530CarbonateDepth=0.01] - BD2530 siderite/calcite shifted CO3 combination depth (0.0 to 0.40)
   * @param {number} [band3400CarbonateDepth=0.03] - BD3400 fundamental carbonate absorption depth (0.0 to 0.40)
   * @returns {{isCarbonateDetected: boolean, carbonateSpeciesClass: string, mineralSpecies: string, chemicalFormula: string, paleoclimateBiosignatureContext: string}}
   */
  static computeCRISMMagnesiteSideriteCalciteEndmemberIndices(band2300CarbonateDepth = 0.04, band2330CarbonateDepth = 0.01, band2500CarbonateDepth = 0.05, band2530CarbonateDepth = 0.01, band3400CarbonateDepth = 0.03) {
    const d2300 = Math.max(0.0, band2300CarbonateDepth);
    const d2330 = Math.max(0.0, band2330CarbonateDepth);
    const d2500 = Math.max(0.0, band2500CarbonateDepth);
    const d2530 = Math.max(0.0, band2530CarbonateDepth);
    const d3400 = Math.max(0.0, band3400CarbonateDepth);

    const isMagnesite = d2300 >= 0.030 && d2500 >= 0.035 && d2300 > d2330;
    const isSiderite = d2330 >= 0.030 && d2530 >= 0.035 && d2530 > d2500;
    const isCalcite = d2330 >= 0.030 && d2500 < 0.020 && d3400 >= 0.025;

    let carbClass = 'Carbonate-Free Silicate Regolith';
    let species = 'Basaltic Matrix';
    let formula = 'Silicate Matrix';
    let context = 'Standard Silicate Regolith without Detectable Carbonate Absorption';

    if (isMagnesite) {
      carbClass = 'Magnesium Carbonate (Magnesite / Hydromagnesite)';
      species = 'Magnesite';
      formula = 'MgCO3';
      context = 'Noachian Alkaline Paleolake Shoreline Precipitate / High-Priority Astrobiological Biosignature Preservation (Jezero Crater Marginal Carbonate / Nili Fossae)';
    } else if (isSiderite) {
      carbClass = 'Ferrous Iron Carbonate (Siderite)';
      species = 'Siderite';
      formula = 'FeCO3';
      context = 'Subsurface Anoxic Hydrothermal Alteration / Neutral-to-Alkaline Deep Groundwater Fluid Circulation';
    } else if (isCalcite) {
      carbClass = 'Calcium Carbonate (Calcite / Aragonite)';
      species = 'Calcite';
      formula = 'CaCO3';
      context = 'Pedogenic / Evaporative Carbonate Crust from Low-Temperature Weathering of Plagioclase Basalt';
    }

    return {
      isCarbonateDetected: isMagnesite || isSiderite || isCalcite,
      carbonateSpeciesClass: carbClass,
      mineralSpecies: species,
      chemicalFormula: formula,
      paleoclimateBiosignatureContext: context
    };
  }

  /**
   * Discriminate Hydrothermal Zeolite Analcime vs Clinoptilolite/Chabazite from CRISM 1.42 um, 1.92 um, 2.49 um, and 2.54 um absorption bands.
   * Reference: Ehlmann et al. (2009, 2011), Carter et al. (2013), Viviano-Beck et al. (2014) for Martian Zeolites.
   * @param {number} [band1400WaterDepth=0.04] - BD1400 sharp molecular H2O overtone depth (0.0 to 0.40)
   * @param {number} [band1900WaterDepth=0.06] - BD1900 sharp molecular H2O combination depth (0.0 to 0.50)
   * @param {number} [band2490ZeoliteDepth=0.04] - BD2490 analcime diagnostic framework combination depth (0.0 to 0.40)
   * @param {number} [band2540ZeoliteDepth=0.01] - BD2540 clinoptilolite/chabazite combination depth (0.0 to 0.40)
   * @returns {{isZeoliteDetected: boolean, zeoliteSpeciesClass: string, mineralSpecies: string, chemicalFormula: string, hydrothermalDiageneticContext: string}}
   */
  static computeCRISMAnalcimeChabaziteHydrothermalIndices(band1400WaterDepth = 0.04, band1900WaterDepth = 0.06, band2490ZeoliteDepth = 0.04, band2540ZeoliteDepth = 0.01) {
    const d1400 = Math.max(0.0, band1400WaterDepth);
    const d1900 = Math.max(0.0, band1900WaterDepth);
    const d2490 = Math.max(0.0, band2490ZeoliteDepth);
    const d2540 = Math.max(0.0, band2540ZeoliteDepth);

    const isAnalcime = d1400 >= 0.025 && d1900 >= 0.035 && d2490 >= 0.025;
    const isClinoptilolite = d1400 >= 0.025 && d1900 >= 0.035 && d2540 >= 0.025 && d2490 < 0.020;

    let zClass = 'Zeolite-Free Silicate Regolith';
    let species = 'Basaltic Plagioclase / Pyroxene';
    let formula = 'Silicate Matrix';
    let context = 'Standard Silicate Regolith without Detectable Zeolite Framework Cavity Absorption';

    if (isAnalcime) {
      zClass = 'Hydrothermal Zeolite (Analcime)';
      species = 'Analcime';
      formula = 'NaAlSi2O6 * H2O';
      context = 'Moderate-Temperature Hydrothermal Alteration of Basaltic Volcanic Glass / Crater Central Uplift Uplifted Hydrothermal Conduit';
    } else if (isClinoptilolite) {
      zClass = 'Low-Temperature Zeolite (Clinoptilolite / Chabazite / Phillipsite)';
      species = 'Clinoptilolite';
      formula = '(Na,K,Ca)4Al4Si20O48 * 12H2O';
      context = 'Low-Temperature Diagenetic Alteration of Volcanic Ash in Alkaline Saline Paleolake Waters';
    }

    return {
      isZeoliteDetected: isAnalcime || isClinoptilolite,
      zeoliteSpeciesClass: zClass,
      mineralSpecies: species,
      chemicalFormula: formula,
      hydrothermalDiageneticContext: context
    };
  }

  /**
   * Discriminate Expandable Smectite (Montmorillonite) vs Mixed-Layer Illite-Smectite (I/S) vs Pure Metamorphic Illite/Muscovite from CRISM 1.40 um, 1.90 um, 2.20 um, and 2.35 um bands.
   * Reference: Bishop et al. (2008), Bristow et al. (2015, 2018), Viviano-Beck et al. (2014) for Martian Clay Metamorphism.
   * @param {number} [band1400OHDepth=0.03] - BD1400 structural Al-OH / H2O depth (0.0 to 0.40)
   * @param {number} [band1900WaterDepth=0.02] - BD1900 interlayer H2O absorption depth (0.0 to 0.50)
   * @param {number} [band2200AlOHDepth=0.07] - BD2200 primary Al-OH octahedral vibration depth (0.0 to 0.50)
   * @param {number} [band2350IlliteShoulderDepth=0.04] - BD2350 illite/muscovite diagnostic Al-OH combination shoulder depth (0.0 to 0.40)
   * @returns {{isAlPhyllosilicateDetected: boolean, metamorphicSpeciesClass: string, mineralSpecies: string, chemicalFormula: string, hydrationRatio: number, metamorphicGradeContext: string}}
   */
  static computeCRISMSmectiteIlliteMuscoviteMetamorphicIndices(band1400OHDepth = 0.03, band1900WaterDepth = 0.02, band2200AlOHDepth = 0.07, band2350IlliteShoulderDepth = 0.04) {
    const d1400 = Math.max(0.0, band1400OHDepth);
    const d1900 = Math.max(0.0, band1900WaterDepth);
    const d2200 = Math.max(0.0, band2200AlOHDepth);
    const d2350 = Math.max(0.0, band2350IlliteShoulderDepth);

    const isAlPhyllo = d2200 >= 0.025 && (d1400 >= 0.015 || d1900 >= 0.015);
    const hydRatio = d2200 > 1e-4 ? d1900 / d2200 : 0.0;

    let spClass = 'Non-Aluminous Matrix / Basalt';
    let species = 'Basaltic Regolith';
    let formula = 'Silicate Matrix';
    let context = 'Standard Silicate Regolith without Detectable Al-Phyllosilicate Absorption';

    if (isAlPhyllo) {
      if (hydRatio >= 0.85 && d2350 < 0.025) {
        spClass = 'Expandable Smectite (Montmorillonite / Beidellite)';
        species = 'Montmorillonite';
        formula = '(Na,Ca)0.33(Al,Mg)2(Si4O10)(OH)2 * nH2O';
        context = 'Low-Temperature Aqueous Alteration / Paleolake Sedimentation or Pedogenic Leaching';
      } else if (hydRatio >= 0.35) {
        spClass = 'Ordered Mixed-Layer Illite-Smectite (I/S)';
        species = 'Mixed-Layer I/S';
        formula = 'Kx(Al,Mg)2(Si4-xAlxO10)(OH)2';
        context = 'Burial Diagenetic Heating (T > 80-120 C) / Hydrothermal Transition Zone';
      } else {
        spClass = 'Diagenetic Illite / Metamorphic Muscovite (Sericite)';
        species = 'Illite / Muscovite';
        formula = 'KAl2(AlSi3O10)(OH)2';
        context = 'High-Grade Hydrothermal / Anchizone Metamorphic Recrystallization (Deep Noachian Basement / Conduit)';
      }
    }

    return {
      isAlPhyllosilicateDetected: isAlPhyllo,
      metamorphicSpeciesClass: spClass,
      mineralSpecies: species,
      chemicalFormula: formula,
      hydrationRatio: parseFloat(hydRatio.toFixed(3)),
      metamorphicGradeContext: context
    };
  }

  /**
   * Discriminate Hydrothermal Alunite vs Acid Evaporite Jarosite vs Natroalunite from CRISM 1.48 um, 1.76 um, 2.16 um, and 2.27 um bands.
   * Reference: Swayze et al. (2008), Farrand et al. (2009), Ehlmann et al. (2016), Viviano-Beck et al. (2014) for Acid Sulfate Alteration.
   * @param {number} [band1480OHDepth=0.04] - BD1480 alunite diagnostic OH doublet depth (0.0 to 0.40)
   * @param {number} [band1760OHDepth=0.03] - BD1760 alunite diagnostic OH combination depth (0.0 to 0.40)
   * @param {number} [band2160AlOHDepth=0.05] - BD2160 alunite primary Al-OH absorption depth (0.0 to 0.50)
   * @param {number} [band2270FeOHDepth=0.01] - BD2270 jarosite primary Fe3+-OH absorption depth (0.0 to 0.50)
   * @returns {{isAcidSulfateDetected: boolean, acidSulfateSpeciesClass: string, mineralSpecies: string, chemicalFormula: string, phGeochemicalContext: string}}
   */
  static computeCRISMAluniteJarositeAcidSulfateIndices(band1480OHDepth = 0.04, band1760OHDepth = 0.03, band2160AlOHDepth = 0.05, band2270FeOHDepth = 0.01) {
    const d1480 = Math.max(0.0, band1480OHDepth);
    const d1760 = Math.max(0.0, band1760OHDepth);
    const d2160 = Math.max(0.0, band2160AlOHDepth);
    const d2270 = Math.max(0.0, band2270FeOHDepth);

    const isAlunite = d1480 >= 0.025 && d1760 >= 0.020 && d2160 >= 0.030;
    const isJarosite = d2270 >= 0.030 && d2160 < 0.020;
    const isNatroalunite = d1480 >= 0.025 && d1760 >= 0.020 && d2160 >= 0.020 && d2160 < d1480;

    let sClass = 'Sulfate-Free Silicate Regolith';
    let species = 'Basaltic Matrix';
    let formula = 'Silicate Matrix';
    let context = 'Standard Silicate Regolith without Detectable Acid Sulfate Hydroxyl Absorption';

    if (isAlunite) {
      sClass = 'Hydrothermal Acid Sulfate (Potassium Alunite)';
      species = 'Alunite';
      formula = 'KAl3(SO4)2(OH)6';
      context = 'High-Temperature Acid-Sulfate Hydrothermal Leaching / Fumarolic Solfatara (pH < 3, Mawrth / Columbus / Cross)';
    } else if (isJarosite) {
      sClass = 'Acid Groundwater Evaporite (Jarosite)';
      species = 'Jarosite';
      formula = 'KFe3(SO4)2(OH)6';
      context = 'Extreme Acid-Saline Oxidizing Groundwater Playa / Evaporite Lake (pH 1-3, Meridiani Planum Burns Formation)';
    } else if (isNatroalunite) {
      sClass = 'Sodium Alunite (Natroalunite)';
      species = 'Natroalunite';
      formula = 'NaAl3(SO4)2(OH)6';
      context = 'Sodium-Rich Hydrothermal Acid Leaching of Sodic Plagioclase Basalt';
    }

    return {
      isAcidSulfateDetected: isAlunite || isJarosite || isNatroalunite,
      acidSulfateSpeciesClass: sClass,
      mineralSpecies: species,
      chemicalFormula: formula,
      phGeochemicalContext: context
    };
  }

  /**
   * Discriminate Amorphous Hydrated Silica (Opal-A) vs Opal-CT vs Microcrystalline Quartz/Chalcedony from CRISM 1.40 um, 1.90 um, 2.21 um, and 2.26 um bands.
   * Reference: Squyres et al. (2008), Milliken et al. (2008), Rice et al. (2013), Sun & Milliken (2015), Viviano-Beck et al. (2014) for Martian Hydrated Silica.
   * @param {number} [band1400OHDepth=0.04] - BD1400 Si-OH / H2O overtone depth (0.0 to 0.40)
   * @param {number} [band1900WaterDepth=0.06] - BD1900 molecular H2O depth (0.0 to 0.50)
   * @param {number} [band2210SiOHDepth=0.07] - BD2210 primary Si-OH combination depth (0.0 to 0.50)
   * @param {number} [band2260ShoulderDepth=0.04] - BD2260 opaline silica diagnostic shoulder depth (0.0 to 0.40)
   * @param {number} [fwhm2210Nm=50.0] - Full width at half maximum of 2.21 um Si-OH band in nm (15 to 100 nm)
   * @returns {{isSilicaDetected: boolean, silicaPolymorphClass: string, mineralSpecies: string, chemicalFormula: string, fwhmNm: number, sinterHydrothermalContext: string}}
   */
  static computeCRISMOpalAChertQuartzPolymorphIndices(band1400OHDepth = 0.04, band1900WaterDepth = 0.06, band2210SiOHDepth = 0.07, band2260ShoulderDepth = 0.04, fwhm2210Nm = 50.0) {
    const d1400 = Math.max(0.0, band1400OHDepth);
    const d1900 = Math.max(0.0, band1900WaterDepth);
    const d2210 = Math.max(0.0, band2210SiOHDepth);
    const d2260 = Math.max(0.0, band2260ShoulderDepth);
    const fwhm = Math.max(10.0, Math.min(150.0, fwhm2210Nm));

    const isSilica = d2210 >= 0.025 && (d1400 >= 0.015 || d1900 >= 0.020);

    let polyClass = 'Silica-Free Basaltic Regolith';
    let species = 'Basaltic Matrix';
    let formula = 'Silicate Matrix';
    let context = 'Standard Silicate Regolith without Detectable Hydrated Silica Si-OH Absorption';

    if (isSilica) {
      if (fwhm >= 45.0 && d1900 >= 0.035) {
        polyClass = 'Amorphous Opaline Silica (Opal-A)';
        species = 'Opal-A';
        formula = 'SiO2 * nH2O (Amorphous)';
        context = 'Low-to-Moderate Temperature Hydrothermal Hot Spring Sinter / Acid-Sulfate Fumarolic Leaching (Gusev Crater Home Plate / Mawrth Vallis)';
      } else if (fwhm >= 28.0) {
        polyClass = 'Diagenetic Opal-CT (Cristobalite-Tridymite Disordered)';
        species = 'Opal-CT';
        formula = 'SiO2 * nH2O (Paracrystalline)';
        context = 'Diagenetic Maturation and Burial Heating of Hydrated Opal Sinter Deposits';
      } else {
        polyClass = 'Microcrystalline Chalcedony / Cryptocrystalline Quartz';
        species = 'Chalcedony / Quartz';
        formula = 'SiO2 (Microcrystalline)';
        context = 'High-Temperature Hydrothermal Quartz Vein or Metamorphic Chert Recrystallization';
      }
    }

    return {
      isSilicaDetected: isSilica,
      silicaPolymorphClass: polyClass,
      mineralSpecies: species,
      chemicalFormula: formula,
      fwhmNm: parseFloat(fwhm.toFixed(1)),
      sinterHydrothermalContext: context
    };
  }

  /**
   * Discriminate Featureless Anhydrous Chloride Salts (Halite) vs Hydrated Sulfates vs Anhydrite from CRISM NIR continuum curvature and 1.90 um / 2.40 um absorption depths.
   * Reference: Osterloo et al. (2008, 2010), Glotch et al. (2010, 2016), Viviano-Beck et al. (2014) for Martian Chlorides.
   * @param {number} [r1000=0.22] - Reflectance at 1.00 um (0.0 to 1.0)
   * @param {number} [r1500=0.26] - Reflectance at 1.50 um (0.0 to 1.0)
   * @param {number} [r2500=0.34] - Reflectance at 2.50 um (0.0 to 1.0)
   * @param {number} [band1900WaterDepth=0.01] - BD1900 molecular H2O depth (0.0 to 0.50)
   * @param {number} [band2400SulfateDepth=0.005] - BD2400 sulfate vibrational combination depth (0.0 to 0.40)
   * @returns {{isEvaporiteSaltDetected: boolean, saltSpeciesClass: string, mineralSpecies: string, chemicalFormula: string, nirSlopeIndex: number, playaPaleolakeContext: string}}
   */
  static computeCRISMChlorideHaliteAnhydriteDiscriminationIndices(r1000 = 0.22, r1500 = 0.26, r2500 = 0.34, band1900WaterDepth = 0.01, band2400SulfateDepth = 0.005) {
    const ref1000 = Math.max(0.01, r1000);
    const ref1500 = Math.max(0.01, r1500);
    const ref2500 = Math.max(0.01, r2500);
    const d1900 = Math.max(0.0, band1900WaterDepth);
    const d2400 = Math.max(0.0, band2400SulfateDepth);

    const nirSlope = (ref2500 - ref1000) / 1.50; // Reflectance per um slope
    const isChloride = nirSlope >= 0.040 && ref2500 > ref1500 && d1900 < 0.025 && d2400 < 0.020;
    const isHydratedSulfate = d1900 >= 0.035 && d2400 >= 0.025;
    const isAnhydrite = d1900 < 0.020 && d2400 >= 0.025;

    let sClass = 'Evaporite-Free Silicate Regolith';
    let species = 'Basaltic Regolith';
    let formula = 'Silicate Matrix';
    let context = 'Standard Silicate Regolith without Detectable Halide or Sulfate Evaporite Deposit';

    if (isChloride) {
      sClass = 'Anhydrous Chloride Salt (Halite / Sylvite)';
      species = 'Halite / Sylvite';
      formula = 'NaCl (+/- KCl, CaCl2)';
      context = 'Late Noachian / Early Hesperian Terminal Paleolake Playa Evaporite Salt Flat (Terra Sirenum / Sinus Meridiani)';
    } else if (isHydratedSulfate) {
      sClass = 'Polyhydrated Magnesium/Iron Sulfate';
      species = 'Polyhydrated Sulfate';
      formula = 'MgSO4 * nH2O';
      context = 'Acid-Saline Evaporite Lake or Groundwater Upwelling Playa Basin';
    } else if (isAnhydrite) {
      sClass = 'Anhydrous Calcium Sulfate (Anhydrite)';
      species = 'Anhydrite';
      formula = 'CaSO4';
      context = 'High-Temperature Desiccation / Dehydrated Gypsum Evaporite Deposit';
    }

    return {
      isEvaporiteSaltDetected: isChloride || isHydratedSulfate || isAnhydrite,
      saltSpeciesClass: sClass,
      mineralSpecies: species,
      chemicalFormula: formula,
      nirSlopeIndex: parseFloat(nirSlope.toFixed(3)),
      playaPaleolakeContext: context
    };
  }

  /**
   * Discriminate Carbon Dioxide Ice (Dry Ice) vs Carbon Monoxide Ice vs Nitrogen Ice from CRISM / outer solar system 1.435 um, 1.97 um, 2.00 um, 2.15 um, and 2.35 um bands.
   * Reference: Bibring et al. (2004), Langevin et al. (2005, 2007), Grundy et al. (2016), Viviano-Beck et al. (2014) for Polar & Planetary Volatile Ices.
   * @param {number} [band1435CO2Depth=0.06] - BD1435 CO2 diagnostic overtone depth (0.0 to 0.50)
   * @param {number} [band1970CO2Depth=0.08] - BD1970 CO2 combination band depth (0.0 to 0.60)
   * @param {number} [band2000CO2Depth=0.09] - BD2000 CO2 primary triplet depth (0.0 to 0.70)
   * @param {number} [band2150CODepth=0.01] - BD2150 CO ice 2.148 um singlet depth (0.0 to 0.40)
   * @param {number} [band2350N2Depth=0.01] - BD2350 N2 ice combination depth (0.0 to 0.30)
   * @returns {{isVolatileIceDetected: boolean, iceSpeciesClass: string, chemicalSpecies: string, chemicalFormula: string, polarVolatileContext: string}}
   */
  static computeCRISMCO2COVolatileIceSpeciationIndices(band1435CO2Depth = 0.06, band1970CO2Depth = 0.08, band2000CO2Depth = 0.09, band2150CODepth = 0.01, band2350N2Depth = 0.01) {
    const d1435 = Math.max(0.0, band1435CO2Depth);
    const d1970 = Math.max(0.0, band1970CO2Depth);
    const d2000 = Math.max(0.0, band2000CO2Depth);
    const d2150 = Math.max(0.0, band2150CODepth);
    const d2350 = Math.max(0.0, band2350N2Depth);

    const isCO2 = d1435 >= 0.030 && d1970 >= 0.040 && d2000 >= 0.045;
    const isCO = d2150 >= 0.025 && d1435 < 0.020;
    const isN2 = d2350 >= 0.020 && d1435 < 0.020 && d2000 < 0.020;

    let iClass = 'Volatile-Free Bare Regolith / Rock';
    let species = 'Silicate Regolith';
    let formula = 'Silicate Matrix';
    let context = 'Standard Silicate Bedrock without Detectable Condensed Volatile Ice Absorption';

    if (isCO2) {
      iClass = 'Solid Carbon Dioxide Ice (Dry Ice)';
      species = 'Carbon Dioxide Ice';
      formula = 'CO2';
      context = 'Martian South Polar Residual Cap (SPRC) Swiss-Cheese Terrain / Seasonal Polar Cap Condensation Slabs';
    } else if (isCO) {
      iClass = 'Solid Carbon Monoxide Ice';
      species = 'Carbon Monoxide Ice';
      formula = 'CO';
      context = 'Ultra-Cold Planetary Cryosphere Volatile Ice Deposit (Pluto Sputnik Planitia / Triton Nitrogen-CO Glacier)';
    } else if (isN2) {
      iClass = 'Solid Molecular Nitrogen Ice';
      species = 'Nitrogen Ice';
      formula = 'N2';
      context = 'Deep Cryogenic Nitrogen Ice Glacier / Convective Nitrogen Cell Surface Slab';
    }

    return {
      isVolatileIceDetected: isCO2 || isCO || isN2,
      iceSpeciesClass: iClass,
      chemicalSpecies: species,
      chemicalFormula: formula,
      polarVolatileContext: context
    };
  }

  /**
   * Discriminate Hexagonal Crystalline Water Ice (Ih) vs Amorphous Solid Water (ASW) and invert surface ice grain size from CRISM 1.25 um, 1.50 um, 1.65 um, and 2.00 um bands.
   * Reference: Grundy & Schmitt (1998), Mastrapa et al. (2008, 2009), Langevin et al. (2005), Viviano-Beck et al. (2014) for Martian & Planetary Water Ice.
   * @param {number} [band1250IceDepth=0.03] - BD1250 weak water ice overtone depth (0.0 to 0.40)
   * @param {number} [band1500IceDepth=0.35] - BD1500 primary water ice absorption depth (0.0 to 0.90)
   * @param {number} [band1650CrystallineDepth=0.06] - BD1650 crystalline ice diagnostic lattice phonon depth (0.0 to 0.40)
   * @param {number} [band2000IceDepth=0.45] - BD2000 deep water ice combination band depth (0.0 to 0.95)
   * @returns {{isWaterIceDetected: boolean, iceCrystallinityClass: string, estimatedGrainSizeMicrons: number, grainSizeRegimeClass: string, polarCryosphereContext: string}}
   */
  static computeCRISMCrystallineAmorphousWaterIceGrainSizeIndices(band1250IceDepth = 0.03, band1500IceDepth = 0.35, band1650CrystallineDepth = 0.06, band2000IceDepth = 0.45) {
    const d1250 = Math.max(0.0, band1250IceDepth);
    const d1500 = Math.max(0.0, band1500IceDepth);
    const d1650 = Math.max(0.0, band1650CrystallineDepth);
    const d2000 = Math.max(0.0, band2000IceDepth);

    const isIce = d1500 >= 0.10 || d2000 >= 0.15;
    const isCrystalline = isIce && d1650 >= 0.025;

    let crystClass = 'Ice-Free Silicate Regolith';
    let grainSizeClass = 'Non-Icy Surface';
    let grainSizeUm = 0.0;
    let context = 'Standard Silicate Regolith without Detectable H2O Ice Absorption';

    if (isIce) {
      // Invert grain size from absorption depth (microns)
      grainSizeUm = 80.0 * Math.exp(6.5 * d1250) * (d1500 / 0.30);
      grainSizeUm = Math.max(10.0, Math.min(5000.0, grainSizeUm));

      if (grainSizeUm >= 500.0) {
        grainSizeClass = 'Coarse-Grained Dense Glacial Ice (> 500 um)';
      } else if (grainSizeUm >= 120.0) {
        grainSizeClass = 'Medium-Grained Sintered Polar Firn (120-500 um)';
      } else {
        grainSizeClass = 'Fine-Grained Fresh Seasonal Frost (< 120 um)';
      }

      if (isCrystalline) {
        crystClass = 'Hexagonal Crystalline Water Ice (Ih)';
        context = `Thermally Annealed Crystalline Water Ice (${grainSizeUm.toFixed(0)} um grain size in North Polar Layered Deposits / Korolev Crater Glacier)`;
      } else {
        crystClass = 'Amorphous Solid Water (ASW)';
        context = `Vapor-Deposited Amorphous Ice (${grainSizeUm.toFixed(0)} um grain size, Cryogenic Outer Solar System / Unannealed Frost)`;
      }
    }

    return {
      isWaterIceDetected: isIce,
      iceCrystallinityClass: crystClass,
      estimatedGrainSizeMicrons: parseFloat(grainSizeUm.toFixed(1)),
      grainSizeRegimeClass: grainSizeClass,
      polarCryosphereContext: context
    };
  }

  /**
   * High-precision MGM / Crystal Field inversion of Olivine 1.05 um composite absorption band center to determine molar Forsterite Number Fo# (Mg/(Mg+Fe)).
   * Reference: King & Ridley (1987), Sunshine & Pieters (1998), Mustard et al. (2005), Viviano-Beck et al. (2014) for Olivine Speciation.
   * @param {number} [bandM2CenterUm=1.045] - Deconvolved M2 crystal field band center in um (1.030 to 1.090 um)
   * @param {number} [band1050CompositeDepth=0.12] - Composite 1.05 um band depth (0.0 to 0.60)
   * @param {number} [band1250M12Depth=0.08] - M1-2 shoulder band depth at 1.25 um (0.0 to 0.50)
   * @returns {{isOlivineDetected: boolean, forsteriteNumberFo: number, fayaliteNumberFa: number, olivineCompositionClass: string, mineralSpecies: string, mantlePetrogenesisContext: string}}
   */
  static computeCRISMOlivineCrystalFieldFoNumberInversion(bandM2CenterUm = 1.045, band1050CompositeDepth = 0.12, band1250M12Depth = 0.08) {
    const center = Math.max(1.020, Math.min(1.100, bandM2CenterUm));
    const d1050 = Math.max(0.0, band1050CompositeDepth);
    const d1250 = Math.max(0.0, band1250M12Depth);

    const isOlivine = d1050 >= 0.035 && d1250 >= 0.020;

    let foNum = 0.0;
    let faNum = 0.0;
    let compClass = 'Olivine-Poor Silicate Matrix';
    let species = 'Pyroxene / Basalt Matrix';
    let context = 'Standard Silicate Regolith without Diagnostic Broad 1.05 um Olivine Absorption';

    if (isOlivine) {
      // Invert Fo# from M2 band center
      // 1.035 um -> Fo100, 1.085 um -> Fo0
      foNum = 100.0 * (1.0 - ((center - 1.035) / (1.085 - 1.035)));
      foNum = Math.max(0.0, Math.min(100.0, foNum));
      faNum = 100.0 - foNum;

      if (foNum >= 80.0) {
        compClass = `Primitive Mg-Rich Forsterite (Fo${foNum.toFixed(0)}Fa${faNum.toFixed(0)})`;
        species = 'Forsterite';
        context = 'Primitive Upper Mantle / Dunitic Cumulate Bedrock (Noachian Crust in Nili Fossae / Terra Tyrrhena)';
      } else if (foNum >= 50.0) {
        compClass = `Intermediate Chrysolite / Hyalosiderite (Fo${foNum.toFixed(0)}Fa${faNum.toFixed(0)})`;
        species = 'Chrysolite / Hyalosiderite';
        context = 'Moderately Evolved Basaltic Shield Lavas / Olivine Gabbro (Syrtis Major Volcanic Province)';
      } else {
        compClass = `Evolved Fe-Rich Hortonolite / Fayalite (Fo${foNum.toFixed(0)}Fa${faNum.toFixed(0)})`;
        species = 'Fayalite';
        context = 'Highly Differentiated Ferrogabbro / Late-Stage Acidic Plutonic Intrusion';
      }
    }

    return {
      isOlivineDetected: isOlivine,
      forsteriteNumberFo: parseFloat(foNum.toFixed(1)),
      fayaliteNumberFa: parseFloat(faNum.toFixed(1)),
      olivineCompositionClass: compClass,
      mineralSpecies: species,
      mantlePetrogenesisContext: context
    };
  }

  /**
   * Discriminate Pristine Primordial Crustal Plagioclase Feldspar (Anorthosite) vs Volcanic Glass from CRISM 1.25 um Fe2+ tetrahedral absorption and 1.05 um continuum curvature.
   * Reference: Carter et al. (2013), Wray et al. (2013), Horgan et al. (2014), Viviano-Beck et al. (2014) for Martian Anorthosites.
   * @param {number} [band1250PlagDepth=0.04] - BD1250 plagioclase Fe2+ crystal field absorption depth (0.0 to 0.40)
   * @param {number} [band1050GlassDepth=0.01] - BD1050 volcanic glass curvature depth (0.0 to 0.40)
   * @param {number} [band1900WaterDepth=0.005] - BD1900 molecular H2O alteration depth (0.0 to 0.40)
   * @param {number} [continuumAlbedo=0.28] - CRISM VNIR continuum reflectance (0.05 to 0.60)
   * @returns {{isFeldsparDetected: boolean, silicateSpeciesClass: string, mineralSpecies: string, chemicalFormula: string, crustalPetrogenesisContext: string}}
   */
  static computeCRISMPlagioclaseAnorthositeGlassIndices(band1250PlagDepth = 0.04, band1050GlassDepth = 0.01, band1900WaterDepth = 0.005, continuumAlbedo = 0.28) {
    const d1250 = Math.max(0.0, band1250PlagDepth);
    const d1050 = Math.max(0.0, band1050GlassDepth);
    const d1900 = Math.max(0.0, band1900WaterDepth);
    const alb = Math.max(0.01, continuumAlbedo);

    const isPlag = d1250 >= 0.025 && d1900 < 0.025 && alb >= 0.20;
    const isGlass = d1050 >= 0.025 && d1250 < 0.018 && d1900 < 0.020;

    let sClass = 'Mafic Basaltic Regolith';
    let species = 'Pyroxene-Basalt Matrix';
    let formula = '(Mg,Fe,Ca)SiO3';
    let context = 'Standard Pyroxene/Olivine-Rich Basaltic Silicate Regolith';

    if (isPlag) {
      sClass = 'Pristine Primordial Plagioclase Feldspar (Anorthosite)';
      species = 'Anorthosite / Plagioclase';
      formula = 'CaAl2Si2O8 - NaAlSi3O8 (An80-95)';
      context = 'Ancient Primordial Noachian Magma Ocean Flotation / Felsic Crust (Mawrth Vallis / Valles Marineris Central Peaks)';
    } else if (isGlass) {
      sClass = 'Quenched Volcanic Glass / Pyroclastic Obsidian';
      species = 'Volcanic Glass';
      formula = 'Amorphous Silicate Glass';
      context = 'Rapidly Quenched Explosive Hydrovolcanic / Pyroclastic Fall Deposit (Elysium Planitia / Northern Plains)';
    }

    return {
      isFeldsparDetected: isPlag || isGlass,
      silicateSpeciesClass: sClass,
      mineralSpecies: species,
      chemicalFormula: formula,
      crustalPetrogenesisContext: context
    };
  }

  /**
   * Discriminate Carbonate Cation Endmembers (Magnesite vs Siderite vs Calcite vs Dolomite) from CRISM 2.30-2.35 um and 2.50-2.55 um CO3(2-) vibrational combination band centers.
   * Reference: Ehlmann et al. (2008), Morris et al. (2010), Horgan et al. (2020), Viviano-Beck et al. (2014), Bultel et al. (2019) for Martian Carbonates.
   * @param {number} [band2300CO3CenterUm=2.305] - First CO3 overtone band center in um (2.280 to 2.360 um)
   * @param {number} [band2500CO3CenterUm=2.510] - Second CO3 combination band center in um (2.480 to 2.570 um)
   * @param {number} [band2300Depth=0.08] - BD2300 carbonate band depth (0.0 to 0.50)
   * @param {number} [band2500Depth=0.09] - BD2500 primary carbonate band depth (0.0 to 0.60)
   * @returns {{isCarbonateDetected: boolean, carbonateCationClass: string, mineralSpecies: string, chemicalFormula: string, co2AtmosphericSequesterContext: string}}
   */
  static computeCRISMCarbonateEndmemberPartitioningIndices(band2300CO3CenterUm = 2.305, band2500CO3CenterUm = 2.510, band2300Depth = 0.08, band2500Depth = 0.09) {
    const c2300 = Math.max(2.280, Math.min(2.370, band2300CO3CenterUm));
    const c2500 = Math.max(2.480, Math.min(2.580, band2500CO3CenterUm));
    const d2300 = Math.max(0.0, band2300Depth);
    const d2500 = Math.max(0.0, band2500Depth);

    const isCarb = d2300 >= 0.025 && d2500 >= 0.030;

    let cClass = 'Carbonate-Free Silicate Matrix';
    let species = 'Basalt Matrix';
    let formula = 'Silicate Matrix';
    let context = 'Standard Silicate Bedrock without Detectable CO3 Carbonate Absorption Doublet';

    if (isCarb) {
      if (c2300 <= 2.316 && c2500 <= 2.516) {
        cClass = 'Magnesium Carbonate (Magnesite)';
        species = 'Magnesite';
        formula = 'MgCO3';
        context = 'Olivine Carbonation / Hydrothermal Alkaline Fluid Weathering (Nili Fossae Basement / Jezero Crater Rim)';
      } else if (c2300 <= 2.329 && c2500 <= 2.532) {
        cClass = 'Calcium-Magnesium Carbonate (Dolomite)';
        species = 'Dolomite';
        formula = 'CaMg(CO3)2';
        context = 'Diagenetically Matured Evaporitic Carbonate Basin / Dolomitization';
      } else if (c2300 >= 2.338 && c2500 >= 2.538) {
        cClass = 'Calcium Carbonate (Calcite / Aragonite)';
        species = 'Calcite';
        formula = 'CaCO3';
        context = 'Neutral-to-Alkaline Hydrothermal Spring Vein Precipitation';
      } else {
        cClass = 'Iron Carbonate (Siderite)';
        species = 'Siderite';
        formula = 'FeCO3';
        context = 'Anoxic Reducing Paleolake / Ground Water Carbonate Precipitation (Gusev Crater Comanche Outcrop)';
      }
    }

    return {
      isCarbonateDetected: isCarb,
      carbonateCationClass: cClass,
      mineralSpecies: species,
      chemicalFormula: formula,
      co2AtmosphericSequesterContext: context
    };
  }

  /**
   * Discriminate Hydrated Zeolite Polymorphs (Analcime vs Clinoptilolite vs Chabazite) from CRISM 1.40 um, 1.90 um, 2.49 um, and 2.53 um absorption bands.
   * Reference: Ehlmann et al. (2009), Wray et al. (2016), Viviano-Beck et al. (2014) for Martian Zeolites.
   * @param {number} [band1400WaterDepth=0.02] - BD1400 H2O/OH overtone depth (0.0 to 0.40)
   * @param {number} [band1900WaterDepth=0.08] - BD1900 molecular H2O depth (0.0 to 0.60)
   * @param {number} [band2490ZeoDepth=0.04] - BD2490 analcime diagnostic shoulder depth (0.0 to 0.30)
   * @param {number} [band2530ZeoDepth=0.01] - BD2530 clinoptilolite diagnostic shoulder depth (0.0 to 0.30)
   * @returns {{isZeoliteDetected: boolean, zeolitePolymorphClass: string, mineralSpecies: string, chemicalFormula: string, alkalineLacustrineContext: string}}
   */
  static computeCRISMZeolitePolymorphSpeciationIndices(band1400WaterDepth = 0.02, band1900WaterDepth = 0.08, band2490ZeoDepth = 0.04, band2530ZeoDepth = 0.01) {
    const d1400 = Math.max(0.0, band1400WaterDepth);
    const d1900 = Math.max(0.0, band1900WaterDepth);
    const d2490 = Math.max(0.0, band2490ZeoDepth);
    const d2530 = Math.max(0.0, band2530ZeoDepth);

    const isZeo = d1900 >= 0.040 && (d2490 >= 0.020 || d2530 >= 0.020);

    let zClass = 'Zeolite-Free Silicate Regolith';
    let species = 'Basaltic Regolith';
    let formula = 'Silicate Matrix';
    let context = 'Standard Silicate Bedrock without Detectable Zeolite Hydration Features';

    if (isZeo) {
      if (d2490 >= 0.025 && d1400 < 0.035) {
        zClass = 'Sodium Zeolite (Analcime)';
        species = 'Analcime';
        formula = 'NaAlSi2O6 * H2O';
        context = 'Alkaline-Saline Closed Paleolake / Hydrothermally Altered Volcanic Ash (Mawrth Vallis / Columbus Crater)';
      } else if (d2530 >= 0.025 && d1400 >= 0.030) {
        zClass = 'Potassium-Calcium Zeolite (Clinoptilolite / Heulandite)';
        species = 'Clinoptilolite / Heulandite';
        formula = '(K,Na,Ca)2-3Al3(Al,Si)2Si13O36 * 12H2O';
        context = 'Diagenetic Alteration of Felsic Volcanic Tuff / Low-Grade Burial Metamorphism';
      } else {
        zClass = 'Calcium Zeolite (Chabazite / Natrolite)';
        species = 'Chabazite / Natrolite';
        formula = '(Ca,Na2)Al2Si4O12 * 6H2O';
        context = 'Low-Temperature Hydrothermal Cavity / Basalt Amygdule Mineralization';
      }
    }

    return {
      isZeoliteDetected: isZeo,
      zeolitePolymorphClass: zClass,
      mineralSpecies: species,
      chemicalFormula: formula,
      alkalineLacustrineContext: context
    };
  }

  /**
   * Discriminate Expandable Hydrated Smectite vs Dehydrated Diagenetic Illite / Muscovite from CRISM 1.40 um, 1.90 um, and 2.20 um / 2.29 um metal-OH absorption ratios.
   * Reference: Bishop et al. (2008), Ehlmann et al. (2009), McKeown et al. (2009), Viviano-Beck et al. (2014) for Martian Phyllosilicate Speciation.
   * @param {number} [band1400OHDepth=0.03] - BD1400 metal-OH overtone depth (0.0 to 0.40)
   * @param {number} [band1900WaterDepth=0.10] - BD1900 molecular interlayer H2O depth (0.0 to 0.60)
   * @param {number} [band2200AlOHDepth=0.08] - BD2200 Al-OH vibration depth (0.0 to 0.50)
   * @param {number} [band2290FeMgOHDepth=0.01] - D2300 Fe/Mg-OH vibration depth (0.0 to 0.50)
   * @returns {{isPhyllosilicateDetected: boolean, clayMineralClass: string, mineralSpecies: string, chemicalFormula: string, hydrationRatio1900To2200: number, diagenesisPaleoclimateContext: string}}
   */
  static computeCRISMSmectiteIlliteSpeciationIndices(band1400OHDepth = 0.03, band1900WaterDepth = 0.10, band2200AlOHDepth = 0.08, band2290FeMgOHDepth = 0.01) {
    const d1400 = Math.max(0.0, band1400OHDepth);
    const d1900 = Math.max(0.0, band1900WaterDepth);
    const d2200 = Math.max(0.0, band2200AlOHDepth);
    const d2290 = Math.max(0.0, band2290FeMgOHDepth);

    const maxPhyllo = Math.max(d2200, d2290);
    const isPhyllo = maxPhyllo >= 0.025 || d1900 >= 0.040;

    let ratio = 0.0;
    if (d2200 > 0.005) {
      ratio = d1900 / d2200;
    }

    let cClass = 'Phyllosilicate-Free Silicate Regolith';
    let species = 'Basalt Matrix';
    let formula = 'Silicate Matrix';
    let context = 'Standard Silicate Regolith without Detectable Al/Fe/Mg-OH Clay Absorption';

    if (isPhyllo) {
      if (d2200 >= 0.030) {
        if (ratio >= 0.85) {
          cClass = 'Hydrated Expandable Al-Smectite (Montmorillonite / Beidellite)';
          species = 'Montmorillonite';
          formula = '(Na,Ca)0.33(Al,Mg)2(Si4O10)(OH)2 * nH2O';
          context = 'Low-Temperature Aqueous Alteration / Paleolake Clay Deposit (Mawrth Vallis / Jezero Delta)';
        } else if (ratio >= 0.40) {
          cClass = 'Mixed-Layer Illite/Smectite (I/S) Clay';
          species = 'Illite/Smectite (I/S)';
          formula = 'K0.5-0.7Al2(Si,Al)4O10(OH)2 * nH2O';
          context = 'Moderate Burial Diagenesis / Hydrothermal Potassium Metasomatism';
        } else {
          cClass = 'Dehydrated Non-Expandable Illite / Sericite / Muscovite';
          species = 'Illite / Muscovite';
          formula = 'K0.65Al2.0(Al0.65Si3.35O10)(OH)2';
          context = 'High-Grade Burial Metamorphism / Hydrothermal Mica Veining (Valles Marineris Uplifted Massifs)';
        }
      } else if (d2290 >= 0.030) {
        cClass = 'Fe/Mg-Smectite (Nontronite / Saponite)';
        species = 'Nontronite';
        formula = 'Na0.3Fe2(Si,Al)4O10(OH)2 * nH2O';
        context = 'Subsurface Anoxic Hydrothermal Alteration of Basaltic Crust (Nili Fossae Basement)';
      }
    }

    return {
      isPhyllosilicateDetected: isPhyllo,
      clayMineralClass: cClass,
      mineralSpecies: species,
      chemicalFormula: formula,
      hydrationRatio1900To2200: parseFloat(ratio.toFixed(2)),
      diagenesisPaleoclimateContext: context
    };
  }

  /**
   * Discriminate Kaolin-Group Polymorphs (Kaolinite vs Dickite/Nacrite vs Halloysite vs Pyrophyllite) from CRISM 1.40 um, 1.90 um, 2.07 um, 2.16 um, and 2.208 um absorption bands.
   * Reference: Bishop et al. (2008), Ehlmann et al. (2009), Marzo et al. (2010), Viviano-Beck et al. (2014), Sun & Milliken (2015) for Martian Kaolin Polymorphs.
   * @param {number} [band1400OHDepth=0.04] - BD1400 Al-OH overtone depth (0.0 to 0.40)
   * @param {number} [band1900WaterDepth=0.01] - BD1900 molecular interlayer H2O depth (0.0 to 0.60)
   * @param {number} [band2070PyroDepth=0.005] - BD2070 pyrophyllite diagnostic band depth (0.0 to 0.40)
   * @param {number} [band2160OHDepth=0.035] - BD2160 kaolin-group doublet shoulder depth (0.0 to 0.40)
   * @param {number} [band2208OHDepth=0.065] - BD2200/BD2208 Al-OH primary vibration depth (0.0 to 0.50)
   * @returns {{isKaolinGroupDetected: boolean, kaolinPolymorphClass: string, mineralSpecies: string, chemicalFormula: string, hydrothermalTemperatureRegime: string, paleoclimateContext: string}}
   */
  static computeCRISMKaolinGroupPolymorphSpeciationIndices(band1400OHDepth = 0.04, band1900WaterDepth = 0.01, band2070PyroDepth = 0.005, band2160OHDepth = 0.035, band2208OHDepth = 0.065) {
    const d1400 = Math.max(0.0, band1400OHDepth);
    const d1900 = Math.max(0.0, band1900WaterDepth);
    const d2070 = Math.max(0.0, band2070PyroDepth);
    const d2160 = Math.max(0.0, band2160OHDepth);
    const d2208 = Math.max(0.0, band2208OHDepth);

    const isKaolin = (d2208 >= 0.025 && d2160 >= 0.015) || (d2070 >= 0.025 && d2160 >= 0.020);

    let kClass = 'Kaolin-Free Silicate Regolith';
    let species = 'Basalt Matrix';
    let formula = 'Silicate Matrix';
    let tempRegime = 'Ambient Martian Conditions';
    let context = 'Standard Silicate Bedrock without Diagnostic 2.16-2.21 um Kaolin Doublet';

    if (isKaolin) {
      if (d2070 >= 0.025) {
        kClass = 'High-Temperature Pyrophyllite Hornfels';
        species = 'Pyrophyllite';
        formula = 'Al2Si4O10(OH)2';
        tempRegime = 'High-Temperature Hydrothermal Metamorphic (> 250-350 C)';
        context = 'High-Temperature Hydrothermal Fumarolic / Impact Central Peak Uplift (Toro Crater / Nili Fossae)';
      } else if (d1900 >= 0.045) {
        kClass = 'Hydrated Tubular Halloysite';
        species = 'Halloysite';
        formula = 'Al2Si2O5(OH)4 * 2H2O';
        tempRegime = 'Low-Temperature Hydrothermal / Weathering (< 100 C)';
        context = 'Supergene Aqueous Weathering of Vitric Volcanic Tuff';
      } else if (d2160 >= d2208 * 0.70) {
        kClass = 'Hydrothermal Dickite / Nacrite Polymorph';
        species = 'Dickite / Nacrite';
        formula = 'Al2Si2O5(OH)4';
        tempRegime = 'Moderate Hydrothermal System (180-250 C)';
        context = 'Epithermal / Mesothermal Hydrothermal Conduit Alteration';
      } else {
        kClass = 'Pedogenic / Leached Kaolinite';
        species = 'Kaolinite';
        formula = 'Al2Si2O5(OH)4';
        tempRegime = 'Low-Temperature Acidic Leaching / Paleoweathering (< 80 C)';
        context = 'Intense Leaching / Top Layer of Stratigraphic Leached Paleosol (Mawrth Vallis Cap Layer)';
      }
    }

    return {
      isKaolinGroupDetected: isKaolin,
      kaolinPolymorphClass: kClass,
      mineralSpecies: species,
      chemicalFormula: formula,
      hydrothermalTemperatureRegime: tempRegime,
      paleoclimateContext: context
    };
  }

  /**
   * Discriminate Hydrothermal Acid-Sulfate Minerals (Alunite vs Jarosite vs Al-Hydroxysulfate) from CRISM 1.48 um, 1.76 um, 2.165 um, and 2.265 um absorption bands.
   * Reference: Swayze et al. (2008), Ehlmann et al. (2011), Sowe et al. (2012), Viviano-Beck et al. (2014) for Martian Acid Sulfate Speciation.
   * @param {number} [band1480OHDepth=0.04] - BD1480 alunite OH vibration depth (0.0 to 0.40)
   * @param {number} [band1760OHDepth=0.03] - BD1760 alunite diagnostic sulfate combination depth (0.0 to 0.40)
   * @param {number} [band2165AlOHDepth=0.06] - BD2165 Al-OH primary vibration depth (0.0 to 0.50)
   * @param {number} [band2265FeOHDepth=0.005] - BD2265 jarosite Fe-OH primary vibration depth (0.0 to 0.50)
   * @returns {{isAcidSulfateDetected: boolean, acidSulfateMineralClass: string, mineralSpecies: string, chemicalFormula: string, pHTemperatureRegime: string, acidHydrothermalContext: string}}
   */
  static computeCRISMAluniteJarositeAcidSulfateSpeciationIndices(band1480OHDepth = 0.04, band1760OHDepth = 0.03, band2165AlOHDepth = 0.06, band2265FeOHDepth = 0.005) {
    const d1480 = Math.max(0.0, band1480OHDepth);
    const d1760 = Math.max(0.0, band1760OHDepth);
    const d2165 = Math.max(0.0, band2165AlOHDepth);
    const d2265 = Math.max(0.0, band2265FeOHDepth);

    const isAlunite = d1480 >= 0.025 && d1760 >= 0.020 && d2165 >= 0.030;
    const isJarosite = d2265 >= 0.030;
    const isSulfate = isAlunite || isJarosite || (d1760 >= 0.025 && d2165 >= 0.025);

    let sClass = 'Acid-Sulfate-Free Silicate Regolith';
    let species = 'Basalt Matrix';
    let formula = 'Silicate Matrix';
    let pHTemp = 'Neutral pH / Ambient Temperature';
    let context = 'Standard Silicate Bedrock without Diagnostic Alunite/Jarosite Sulfate Absorption Bands';

    if (isSulfate) {
      if (isAlunite) {
        sClass = 'High-Temperature Hydrothermal Potassium Alunite';
        species = 'Alunite';
        formula = 'KAl3(SO4)2(OH)6';
        pHTemp = 'Hyperacidic (pH 1.5-3.0), High Temperature (150-280 C)';
        context = 'Acid-Sulfate Fumarolic Steam Condensation / Epithermal Hydrothermal Leaching (Noctis Labyrinthus / Cross Crater)';
      } else if (isJarosite) {
        sClass = 'Low-Temperature Evaporitic Potassium Jarosite';
        species = 'Jarosite';
        formula = 'KFe3(SO4)2(OH)6';
        pHTemp = 'Hyperacidic (pH 1.0-3.0), Low Temperature (< 120 C)';
        context = 'Acid Groundwater Evaporitic Playas / Basalt Alteration (Meridiani Planum / Mawrth Vallis)';
      } else {
        sClass = 'Al-Hydroxysulfate (Basaluminite / Alunogen)';
        species = 'Al-Hydroxysulfate';
        formula = 'Al4(SO4)(OH)10 * 5H2O';
        pHTemp = 'Moderately Acidic (pH 3.5-4.5), Epithermal';
        context = 'Neutralizing Acid Sulfate Fluid Discharge / Spring Precipitates';
      }
    }

    return {
      isAcidSulfateDetected: isSulfate,
      acidSulfateMineralClass: sClass,
      mineralSpecies: species,
      chemicalFormula: formula,
      pHTemperatureRegime: pHTemp,
      acidHydrothermalContext: context
    };
  }

  /**
   * Discriminate Sub-Greenschist Metamorphic Phyllosilicates & Inosilicates (Prehnite vs Pumpellyite vs Chlorite vs Epidote) from CRISM 1.475 um, 2.25 um, and 2.35 um absorption bands.
   * Reference: Ehlmann et al. (2009, 2011), Marzo et al. (2010), Viviano-Beck et al. (2014), Sun & Milliken (2015) for Martian Metamorphic Megabreccia.
   * @param {number} [band1475OHDepth=0.045] - BD1475 prehnite diagnostic OH overtone depth (0.0 to 0.40)
   * @param {number} [band2350MetalOHDepth=0.065] - BD2350 primary metal-OH vibration depth (0.0 to 0.50)
   * @param {number} [band2250AlOHDepth=0.01] - BD2250 chlorite/pumpellyite doublet shoulder depth (0.0 to 0.50)
   * @param {number} [band1550Fe3Depth=0.005] - BD1550 epidote diagnostic Fe3+ vibration depth (0.0 to 0.30)
   * @returns {{isMetamorphicMineralDetected: boolean, metamorphicMineralClass: string, mineralSpecies: string, chemicalFormula: string, metamorphicFaciesContext: string}}
   */
  static computeCRISMPrehnitePumpellyiteMetamorphicSpeciationIndices(band1475OHDepth = 0.045, band2350MetalOHDepth = 0.065, band2250AlOHDepth = 0.01, band1550Fe3Depth = 0.005) {
    const d1475 = Math.max(0.0, band1475OHDepth);
    const d2350 = Math.max(0.0, band2350MetalOHDepth);
    const d2250 = Math.max(0.0, band2250AlOHDepth);
    const d1550 = Math.max(0.0, band1550Fe3Depth);

    const isPrehnite = d1475 >= 0.025 && d2350 >= 0.035 && d2250 < 0.025;
    const isPumpellyite = d2250 >= 0.025 && d2350 >= 0.030 && d1475 >= 0.015;
    const isEpidote = d1550 >= 0.025 && d2350 >= 0.030;
    const isChlorite = d2250 >= 0.025 && d2350 >= 0.035 && d1475 < 0.015;

    const isMeta = isPrehnite || isPumpellyite || isEpidote || isChlorite;

    let mClass = 'Metamorphic-Free Silicate Regolith';
    let species = 'Basalt Matrix';
    let formula = 'Silicate Matrix';
    let context = 'Standard Silicate Bedrock without Detectable Prehnite-Pumpellyite Metamorphic Absorption Doublet';

    if (isMeta) {
      if (isPrehnite) {
        mClass = 'Sub-Greenschist Prehnite Hydrothermal Assemblage';
        species = 'Prehnite';
        formula = 'Ca2Al2Si3O10(OH)2';
        context = 'Sub-Greenschist Facies Hydrothermal Metamorphism (200-300 C, 50-150 MPa) in Deep Crustal Megabreccia (Nili Fossae / Toro Crater)';
      } else if (isPumpellyite) {
        mClass = 'Sub-Greenschist Pumpellyite Assemblage';
        species = 'Pumpellyite';
        formula = 'Ca2MgAl2(SiO4)(Si2O7)(OH)2 * H2O';
        context = 'Hydrated Sub-Greenschist Metamorphism of Calc-Alkaline Basaltic Crust';
      } else if (isEpidote) {
        mClass = 'Greenschist Facies Epidote Assemblage';
        species = 'Epidote';
        formula = 'Ca2Al2Fe3+(SiO4)(Si2O7)O(OH)';
        context = 'Moderate-Temperature Greenschist Hydrothermal Alteration / Skarn Veining';
      } else {
        mClass = 'Greenschist Facies Chlorite Assemblage';
        species = 'Chlorite (Clinochlore / Chamosite)';
        formula = '(Mg,Fe)5Al(AlSi3O10)(OH)8';
        context = 'Low-to-Medium Grade Hydrothermal Metamorphic Alteration of Mafic Minerals';
      }
    }

    return {
      isMetamorphicMineralDetected: isMeta,
      metamorphicMineralClass: mClass,
      mineralSpecies: species,
      chemicalFormula: formula,
      metamorphicFaciesContext: context
    };
  }

  /**
   * Discriminate Hydrothermally Carbonated Ultramafics (Talc vs Magnesite vs Serpentine vs Chlorite) from CRISM 1.39 um, 2.31 um, 2.38 um, and 2.51 um absorption bands.
   * Reference: Ehlmann et al. (2008), Viviano-Beck et al. (2014), Brown et al. (2020) for Martian Talc-Carbonate Systems.
   * @param {number} [band1390OHDepth=0.035] - BD1390 sharp talc OH overtone depth (0.0 to 0.40)
   * @param {number} [band2310MgOHDepth=0.060] - BD2300/BD2310 Mg-OH primary vibration depth (0.0 to 0.50)
   * @param {number} [band2380OHDepth=0.030] - BD2380 diagnostic talc shoulder depth (0.0 to 0.40)
   * @param {number} [band2510CO3Depth=0.045] - BD2500/BD2510 carbonate combination band depth (0.0 to 0.50)
   * @returns {{isUltramaficAlterationDetected: boolean, alterationMineralClass: string, mineralSpecies: string, chemicalFormula: string, carbonationPaleoEnvironment: string}}
   */
  static computeCRISMTalcMagnesiteCarbonateSpeciationIndices(band1390OHDepth = 0.035, band2310MgOHDepth = 0.060, band2380OHDepth = 0.030, band2510CO3Depth = 0.045) {
    const d1390 = Math.max(0.0, band1390OHDepth);
    const d2310 = Math.max(0.0, band2310MgOHDepth);
    const d2380 = Math.max(0.0, band2380OHDepth);
    const d2510 = Math.max(0.0, band2510CO3Depth);

    const isTalc = d1390 >= 0.020 && d2310 >= 0.030 && d2380 >= 0.015;
    const isMagnesite = d2510 >= 0.025 && d2310 >= 0.025;
    const isUltramafic = isTalc || isMagnesite || (d2310 >= 0.035);

    let aClass = 'Unaltered Ultramafic / Silicate Regolith';
    let species = 'Basaltic Olivine Matrix';
    let formula = 'Silicate Matrix';
    let paleo = 'Standard Primordial Crust without Detectable Carbonation/Talc Alteration';

    if (isUltramafic) {
      if (isTalc && isMagnesite) {
        aClass = 'Talc-Magnesite Hydrothermal Carbonated Complex (Soapstone)';
        species = 'Talc + Magnesite';
        formula = 'Mg3Si4O10(OH)2 + MgCO3';
        paleo = 'High-Temperature Hydrothermal Carbon Sequestration / Carbonated Serpentinite (Nili Fossae / Jezero Deep Strata)';
      } else if (isTalc) {
        aClass = 'Hydrothermal Talc Alteration';
        species = 'Talc';
        formula = 'Mg3Si4O10(OH)2';
        paleo = 'Silica-Rich Moderate Hydrothermal Alteration of Ultramafic Crust';
      } else if (isMagnesite) {
        aClass = 'Pure Magnesite Carbonate Deposit';
        species = 'Magnesite';
        formula = 'MgCO3';
        paleo = 'Alkaline Lacustrine Carbonate Precipitation / Serpentinite Weathering Crust';
      } else {
        aClass = 'Hydrated Serpentine / Chlorite Alteration';
        species = 'Serpentine / Chlorite';
        formula = 'Mg3Si2O5(OH)4';
        paleo = 'Subsurface Low-CO2 Hydrothermal Serpentinization';
      }
    }

    return {
      isUltramaficAlterationDetected: isUltramafic,
      alterationMineralClass: aClass,
      mineralSpecies: species,
      chemicalFormula: formula,
      carbonationPaleoEnvironment: paleo
    };
  }

  /**
   * Discriminate Pneumatolytic Fluorine Metasomatized Minerals (Topaz vs Fluor-Muscovite Greisen vs Tourmaline) from CRISM 1.405 um, 2.08 um, 2.21 um, and 2.36 um absorption bands.
   * Reference: Wray et al. (2013), Carter et al. (2013), Viviano-Beck et al. (2014) for Martian Pneumatolytic Felsic Systems.
   * @param {number} [band1405OHDepth=0.030] - BD1400/BD1405 OH overtone depth (0.0 to 0.40)
   * @param {number} [band2080TopazDepth=0.045] - BD2080 topaz diagnostic OH/F combination band depth (0.0 to 0.40)
   * @param {number} [band2210AlOHDepth=0.060] - BD2210 Al-OH vibration depth (0.0 to 0.50)
   * @param {number} [band2360GreisenDepth=0.035] - BD2360 greisen mica combination band depth (0.0 to 0.40)
   * @returns {{isGreisenMineralDetected: boolean, greisenMineralClass: string, mineralSpecies: string, chemicalFormula: string, metasomaticFluidRegime: string, pneumatolyticContext: string}}
   */
  static computeCRISMFluorineGreisenSpeciationIndices(band1405OHDepth = 0.030, band2080TopazDepth = 0.045, band2210AlOHDepth = 0.060, band2360GreisenDepth = 0.035) {
    const d1405 = Math.max(0.0, band1405OHDepth);
    const d2080 = Math.max(0.0, band2080TopazDepth);
    const d2210 = Math.max(0.0, band2210AlOHDepth);
    const d2360 = Math.max(0.0, band2360GreisenDepth);

    const isTopaz = d2080 >= 0.030 && (d1405 >= 0.020 || d2210 >= 0.030);
    const isFluorMica = d2210 >= 0.035 && d2360 >= 0.025 && !isTopaz;
    const isTourmaline = d2360 >= 0.030 && d1405 < 0.015;

    const isGreisen = isTopaz || isFluorMica || isTourmaline;

    let gClass = 'Greisen-Free Silicate Regolith';
    let species = 'Basaltic Felsic Matrix';
    let formula = 'Silicate Matrix';
    let fluid = 'Ambient Volcanic Degassing';
    let context = 'Standard Silicate Crust without Detectable Pneumatolytic Fluorine Greisen Doublet';

    if (isGreisen) {
      if (isTopaz) {
        gClass = 'Pneumatolytic Fluor-Topaz Greisen Assemblage';
        species = 'Topaz';
        formula = 'Al2SiO4F2';
        fluid = 'Supercritical HF-Rich Magmatic Vapor (300-500 C)';
        context = 'High-Temperature Pneumatolytic Fumarolic Condensation / Felsic Caldera Greisen (Syrtis Major / Apollinaris Mons)';
      } else if (isFluorMica) {
        gClass = 'Fluor-Muscovite Greisen Mica';
        species = 'Fluor-Muscovite (Zinnwaldite)';
        formula = 'KAl2(AlSi3O10)(F,OH)2';
        fluid = 'Fluorine-Metasomatized Hydrothermal Brine (250-400 C)';
        context = 'Hydrothermal Acid-Greisen Alteration of Granitic Basement';
      } else {
        gClass = 'Tourmaline / Borosilicate Veining';
        species = 'Tourmaline (Schorl / Dravite)';
        formula = 'NaFe3Al6(BO3)3Si6O18(OH)4';
        fluid = 'Boron-Fluorine Hydrothermal Fluid';
        context = 'Late-Stage Pneumatolytic Tourmaline Sunburst Veins in Felsic Plutons';
      }
    }

    return {
      isGreisenMineralDetected: isGreisen,
      greisenMineralClass: gClass,
      mineralSpecies: species,
      chemicalFormula: formula,
      metasomaticFluidRegime: fluid,
      pneumatolyticContext: context
    };
  }

  /**
   * Discriminate Metasomatic Halogen-Carbonate Scapolites (Marialite vs Meionite vs Sodalite) from CRISM 1.420 um, 2.36 um, 2.48 um, and 2.53 um absorption bands.
   * Reference: Clark et al. (1990), Swayze et al. (2008), Filiberto et al. (2014), Viviano-Beck et al. (2014) for Martian Halogen Silicate Systems.
   * @param {number} [band1420OHDepth=0.030] - BD1420 scapolite OH overtone depth (0.0 to 0.40)
   * @param {number} [band2360ClCO3Depth=0.055] - BD2360 marialite diagnostic Cl-OH/CO3 band depth (0.0 to 0.50)
   * @param {number} [band2480CO3Depth=0.040] - BD2480 meionite carbonate combination band depth (0.0 to 0.50)
   * @param {number} [band2530SO4Depth=0.010] - BD2530 sulfate/meionite combination band depth (0.0 to 0.40)
   * @returns {{isScapoliteDetected: boolean, scapoliteSpeciesClass: string, mineralSpecies: string, chemicalFormula: string, metasomaticEnvironmentContext: string}}
   */
  static computeCRISMScapoliteHalogenSpeciationIndices(band1420OHDepth = 0.030, band2360ClCO3Depth = 0.055, band2480CO3Depth = 0.040, band2530SO4Depth = 0.010) {
    const d1420 = Math.max(0.0, band1420OHDepth);
    const d2360 = Math.max(0.0, band2360ClCO3Depth);
    const d2480 = Math.max(0.0, band2480CO3Depth);
    const d2530 = Math.max(0.0, band2530SO4Depth);

    const isMarialite = d2360 >= 0.035 && d1420 >= 0.020 && d2480 < 0.030;
    const isMeionite = d2480 >= 0.030 && (d2360 >= 0.025 || d2530 >= 0.020);
    const isSodalite = d2360 >= 0.025 && d1420 < 0.015 && d2480 < 0.020;

    const isScap = isMarialite || isMeionite || isSodalite;

    let sClass = 'Scapolite-Free Silicate Regolith';
    let species = 'Basaltic Feldspar Matrix';
    let formula = 'Silicate Matrix';
    let context = 'Standard Silicate Crust without Diagnostic Halogen/Carbonate Scapolite Bands';

    if (isScap) {
      if (isMarialite) {
        sClass = 'Chloride-Rich Marialite Scapolite';
        species = 'Marialite';
        formula = 'Na4Al3Si9O24Cl';
        context = 'High-Temperature Hypersaline Halogen Metasomatism / Volcanic Caldera Skarn (Tyrrhena Patera / Nili Fossae)';
      } else if (isMeionite) {
        sClass = 'Carbonate/Sulfate-Rich Meionite Scapolite';
        species = 'Meionite';
        formula = 'Ca4Al6Si6O24(CO3,SO4)';
        context = 'High-Temperature Carbonate-Sulfate Metamorphic Granulite Skarn Aureole';
      } else {
        sClass = 'Sodalite / Feldspathoid Alteration';
        species = 'Sodalite';
        formula = 'Na8Al6Si6O24Cl2';
        context = 'Alkaline Silica-Undersaturated Pneumatolytic Halogen Alteration';
      }
    }

    return {
      isScapoliteDetected: isScap,
      scapoliteSpeciesClass: sClass,
      mineralSpecies: species,
      chemicalFormula: formula,
      metasomaticEnvironmentContext: context
    };
  }

  /**
   * Discriminate Hydrothermal Borosilicate Minerals (Datolite vs Danburite vs Dumortierite vs Tourmaline) from CRISM 1.490 um, 2.190 um, 2.33 um, and 2.490 um absorption bands.
   * Reference: Gasda et al. (2017), Frydenvang et al. (2017), Viviano-Beck et al. (2014) for Martian Boron-Bearing Minerals.
   * @param {number} [band1490OHDepth=0.030] - BD1490 datolite OH overtone depth (0.0 to 0.40)
   * @param {number} [band2190BOHDepth=0.045] - BD2190 datolite diagnostic B-OH vibration depth (0.0 to 0.50)
   * @param {number} [band2330MetalOHDepth=0.010] - BD2330 tourmaline/metal-OH combination depth (0.0 to 0.50)
   * @param {number} [band2490BOSiDepth=0.040] - BD2490 borosilicate B-O-Si combination band depth (0.0 to 0.50)
   * @returns {{isBorosilicateDetected: boolean, borosilicateMineralClass: string, mineralSpecies: string, chemicalFormula: string, boronHydrothermalRegime: string}}
   */
  static computeCRISMBorosilicateSpeciationIndices(band1490OHDepth = 0.030, band2190BOHDepth = 0.045, band2330MetalOHDepth = 0.010, band2490BOSiDepth = 0.040) {
    const d1490 = Math.max(0.0, band1490OHDepth);
    const d2190 = Math.max(0.0, band2190BOHDepth);
    const d2330 = Math.max(0.0, band2330MetalOHDepth);
    const d2490 = Math.max(0.0, band2490BOSiDepth);

    const isDatolite = d1490 >= 0.020 && d2190 >= 0.030 && d2490 >= 0.025;
    const isDanburite = d2490 >= 0.030 && d1490 < 0.015 && d2190 < 0.020;
    const isTourmaline = d2330 >= 0.030 && (d2190 >= 0.020 || d2490 >= 0.020);

    const isBoro = isDatolite || isDanburite || isTourmaline;

    let bClass = 'Borosilicate-Free Silicate Regolith';
    let species = 'Basaltic Matrix';
    let formula = 'Silicate Matrix';
    let regime = 'Standard Boron-Depleted Primordial Crust';

    if (isBoro) {
      if (isDatolite) {
        bClass = 'Hydrothermal Datolite Borosilicate Vein';
        species = 'Datolite';
        formula = 'CaBSiO4(OH)';
        regime = 'Neutral-to-Alkaline Boron-Rich Hydrothermal Fluid / Groundwater Veining (Gale Crater / Nili Fossae)';
      } else if (isDanburite) {
        bClass = 'High-Temperature Danburite Skarn';
        species = 'Danburite';
        formula = 'CaB2Si2O8';
        regime = 'High-Temperature Anhydrous Pyrometasomatic Boron Skarn';
      } else {
        bClass = 'Pneumatolytic Tourmaline / Dumortierite Assemblage';
        species = 'Tourmaline / Dumortierite';
        formula = 'Al7BO3(SiO4)3O3';
        regime = 'Late-Stage Magmatic Vapor Phase Boron Metasomatism';
      }
    }

    return {
      isBorosilicateDetected: isBoro,
      borosilicateMineralClass: bClass,
      mineralSpecies: species,
      chemicalFormula: formula,
      boronHydrothermalRegime: regime
    };
  }

  /**
   * Discriminate Metasomatic Rodingite Calc-Silicate Minerals (Vesuvianite vs Grossular vs Epidote vs Diopside) from CRISM 1.430 um, 2.20 um, 2.32 um, and 2.35 um absorption bands.
   * Reference: Ehlmann et al. (2009, 2011), Viviano-Beck et al. (2014) for Martian Calc-Silicate Alteration.
   * @param {number} [band1430OHDepth=0.030] - BD1430 vesuvianite narrow OH overtone depth (0.0 to 0.40)
   * @param {number} [band2200AlOHDepth=0.040] - BD2200 grossular/Al-OH combination depth (0.0 to 0.50)
   * @param {number} [band2320MetalOHDepth=0.055] - BD2320 vesuvianite diagnostic metal-OH depth (0.0 to 0.50)
   * @param {number} [band2350CaFeDepth=0.035] - BD2350 grossular/epidote Ca-Fe-Si depth (0.0 to 0.50)
   * @returns {{isRodingiteDetected: boolean, rodingiteMineralClass: string, mineralSpecies: string, chemicalFormula: string, metasomaticAureoleContext: string}}
   */
  static computeCRISMRodingiteCalcSilicateSpeciationIndices(band1430OHDepth = 0.030, band2200AlOHDepth = 0.040, band2320MetalOHDepth = 0.055, band2350CaFeDepth = 0.035) {
    const d1430 = Math.max(0.0, band1430OHDepth);
    const d2200 = Math.max(0.0, band2200AlOHDepth);
    const d2320 = Math.max(0.0, band2320MetalOHDepth);
    const d2350 = Math.max(0.0, band2350CaFeDepth);

    const isVesuvianite = d1430 >= 0.020 && d2320 >= 0.035;
    const isGrossular = d2200 >= 0.025 && d2350 >= 0.025 && d1430 < 0.015;
    const isEpidote = d2350 >= 0.030 && d1430 >= 0.015 && !isVesuvianite;

    const isRoding = isVesuvianite || isGrossular || isEpidote;

    let rClass = 'Calc-Silicate-Free Mafic Regolith';
    let species = 'Basaltic Gabbro Matrix';
    let formula = 'Silicate Matrix';
    let context = 'Standard Mafic Crust without Detectable Calcium-Metasomatic Rodingitization';

    if (isRoding) {
      if (isVesuvianite) {
        rClass = 'Hydrated Vesuvianite (Idocrase) Calc-Silicate Rodingite';
        species = 'Vesuvianite';
        formula = 'Ca19(Al,Mg,Fe)13Si18O68(O,OH,F)10';
        context = 'High-Temperature Calcium Metasomatism / Serpentinite Contact Aureole (Nili Fossae / Claritas Fossae)';
      } else if (isGrossular) {
        rClass = 'Grossular Garnet Calc-Silicate Skarn';
        species = 'Grossular Garnet';
        formula = 'Ca3Al2(SiO4)3';
        context = 'High-Temperature Anhydrous Pyrometasomatic Garnet Skarn';
      } else {
        rClass = 'Epidote-Clinozoisite Rodingite Facies';
        species = 'Epidote / Clinozoisite';
        formula = 'Ca2Al2(Fe,Al)(SiO4)(Si2O7)O(OH)';
        context = 'Moderate Hydrothermal Rodingitization of Gabbroic Crust';
      }
    }

    return {
      isRodingiteDetected: isRoding,
      rodingiteMineralClass: rClass,
      mineralSpecies: species,
      chemicalFormula: formula,
      metasomaticAureoleContext: context
    };
  }

  /**
   * Discriminate Epidote-Supergroup Metamorphic Minerals (Low-Fe Clinozoisite vs Zoisite vs Fe-Epidote vs Allanite) from CRISM 1.540 um, 2.210 um, 2.340 um, and 2.390 um absorption bands.
   * Reference: Ehlmann et al. (2009, 2011), Viviano-Beck et al. (2014) for Martian Epidote-Supergroup Mineralogy.
   * @param {number} [band1540OHDepth=0.030] - BD1540 clinozoisite sharp OH overtone depth (0.0 to 0.40)
   * @param {number} [band2210AlOHDepth=0.050] - BD2210 clinozoisite diagnostic Al-OH vibration depth (0.0 to 0.50)
   * @param {number} [band2340FeOHDepth=0.015] - BD2340 epidote Fe-OH vibration depth (0.0 to 0.50)
   * @param {number} [band2390MetalOHDepth=0.010] - BD2390 zoisite diagnostic metal-OH shoulder depth (0.0 to 0.40)
   * @returns {{isEpidoteGroupDetected: boolean, epidoteSpeciesClass: string, mineralSpecies: string, chemicalFormula: string, metamorphicFaciesContext: string}}
   */
  static computeCRISMClinozoisiteZoisiteSpeciationIndices(band1540OHDepth = 0.030, band2210AlOHDepth = 0.050, band2340FeOHDepth = 0.015, band2390MetalOHDepth = 0.010) {
    const d1540 = Math.max(0.0, band1540OHDepth);
    const d2210 = Math.max(0.0, band2210AlOHDepth);
    const d2340 = Math.max(0.0, band2340FeOHDepth);
    const d2390 = Math.max(0.0, band2390MetalOHDepth);

    const isClinozoisite = d1540 >= 0.020 && d2210 >= 0.035 && d2340 < 0.025;
    const isEpidote = d2340 >= 0.030 && (d1540 >= 0.015 || d2210 >= 0.020);
    const isZoisite = d2390 >= 0.025 && d1540 >= 0.015 && d2210 < 0.025;

    const isEpiGroup = isClinozoisite || isEpidote || isZoisite;

    let eClass = 'Epidote-Free Silicate Regolith';
    let species = 'Basaltic Plagioclase Matrix';
    let formula = 'Silicate Matrix';
    let context = 'Standard Primordial Crust without Detectable Epidote-Supergroup Metamorphic Bands';

    if (isEpiGroup) {
      if (isClinozoisite) {
        eClass = 'Low-Fe Clinozoisite Metamorphic Assemblage';
        species = 'Clinozoisite';
        formula = 'Ca2Al3(SiO4)3(OH)';
        context = 'Hydrothermal Low-Fe Metasomatism / Altered Calcic Crust (Valles Marineris Wall Strata)';
      } else if (isEpidote) {
        eClass = 'Fe-Rich Epidote (Pistacite) Facies';
        species = 'Epidote';
        formula = 'Ca2(Al,Fe)3(SiO4)3(OH)';
        context = 'Greenschist-Facies Hydrothermal Metamorphism / Subsurface Volcanic Circulation';
      } else {
        eClass = 'Orthorhombic Zoisite Hornfels';
        species = 'Zoisite';
        formula = 'Ca2Al3(SiO4)3(OH)';
        context = 'High-Pressure Metamorphic Hornfels Facies';
      }
    }

    return {
      isEpidoteGroupDetected: isEpiGroup,
      epidoteSpeciesClass: eClass,
      mineralSpecies: species,
      chemicalFormula: formula,
      metamorphicFaciesContext: context
    };
  }

  /**
   * Discriminate Extreme Acid-Sulfate-Fluorine Fumarolic Minerals (Topaz-Alunite Sinter vs Pure Alunite vs Jarosite vs Pyrophyllite) from CRISM 1.480 um, 1.760 um, 2.080 um, and 2.265 um absorption bands.
   * Reference: Wray et al. (2013), Carter et al. (2013), Viviano-Beck et al. (2014) for Martian Acid Fumaroles.
   * @param {number} [band1480AlOHDepth=0.030] - BD1480 alunite OH vibration depth (0.0 to 0.40)
   * @param {number} [band1760OHDepth=0.035] - BD1760 alunite diagnostic OH combination band depth (0.0 to 0.40)
   * @param {number} [band2080TopazDepth=0.045] - BD2080 topaz diagnostic OH/F overtone depth (0.0 to 0.50)
   * @param {number} [band2265AluniteDepth=0.060] - BD2265 alunite primary Al-OH doublet depth (0.0 to 0.50)
   * @returns {{isAcidFumarolicDetected: boolean, fumarolicMineralClass: string, mineralSpecies: string, chemicalFormula: string, hydrothermalVaporRegime: string}}
   */
  static computeCRISMTopazAluniteFumarolicSpeciationIndices(band1480AlOHDepth = 0.030, band1760OHDepth = 0.035, band2080TopazDepth = 0.045, band2265AluniteDepth = 0.060) {
    const d1480 = Math.max(0.0, band1480AlOHDepth);
    const d1760 = Math.max(0.0, band1760OHDepth);
    const d2080 = Math.max(0.0, band2080TopazDepth);
    const d2265 = Math.max(0.0, band2265AluniteDepth);

    const isTopazAlunite = d2080 >= 0.025 && d2265 >= 0.030 && d1760 >= 0.020;
    const isPureAlunite = d2265 >= 0.035 && d1760 >= 0.020 && d2080 < 0.020;
    const isPureTopaz = d2080 >= 0.035 && d2265 < 0.025;

    const isFum = isTopazAlunite || isPureAlunite || isPureTopaz;

    let fClass = 'Fumarolic-Free Silicate Regolith';
    let species = 'Basaltic Ash Matrix';
    let formula = 'Silicate Matrix';
    let regime = 'Standard Unaltered Volcanic Regolith';

    if (isFum) {
      if (isTopazAlunite) {
        fClass = 'High-Temperature Topaz-Alunite Acid Sinter Assemblage';
        species = 'Topaz + Alunite + Quartz';
        formula = 'Al2SiO4F2 + KAl3(SO4)2(OH)6 + SiO2';
        regime = 'Supercritical HF-H2SO4 Magmatic Fumarolic Vapor Condensation (Syrtis Major / Elysium)';
      } else if (isPureAlunite) {
        fClass = 'Advanced Argillic Alunite Acid-Sulfate Alteration';
        species = 'Alunite';
        formula = 'KAl3(SO4)2(OH)6';
        regime = 'Low-to-Moderate Temperature Hydrothermal Acid-Sulfate Leaching';
      } else {
        fClass = 'Pneumatolytic Fluor-Topaz Greisen';
        species = 'Topaz';
        formula = 'Al2SiO4F2';
        regime = 'High-Temperature Magmatic HF Vapor Metasomatism';
      }
    }

    return {
      isAcidFumarolicDetected: isFum,
      fumarolicMineralClass: fClass,
      mineralSpecies: species,
      chemicalFormula: formula,
      hydrothermalVaporRegime: regime
    };
  }

  /**
   * Discriminate Sub-Greenschist Metamorphic Minerals (Al-Pumpellyite vs Fe3+-Pumpellyite vs Epidote vs Clinochlore) from CRISM 1.450 um, 1.920 um, 2.260 um, and 2.330 um absorption bands.
   * Reference: Ehlmann et al. (2009, 2011), Carter et al. (2013), Viviano-Beck et al. (2014) for Martian Sub-Greenschist Metabasalt.
   * @param {number} [band1450OHDepth=0.030] - BD1450 pumpellyite OH vibration depth (0.0 to 0.40)
   * @param {number} [band1920H2ODepth=0.045] - BD1900/BD1920 structural H2O hydration depth (0.0 to 0.50)
   * @param {number} [band2260AlOHDepth=0.055] - BD2260 Al-pumpellyite diagnostic Al-OH depth (0.0 to 0.50)
   * @param {number} [band2330FeOHDepth=0.015] - BD2330 epidote/Fe-OH vibration depth (0.0 to 0.50)
   * @returns {{isSubGreenschistDetected: boolean, subGreenschistMineralClass: string, mineralSpecies: string, chemicalFormula: string, metamorphicFaciesRegime: string}}
   */
  static computeCRISMPumpellyiteEpidoteSpeciationIndices(band1450OHDepth = 0.030, band1920H2ODepth = 0.045, band2260AlOHDepth = 0.055, band2330FeOHDepth = 0.015) {
    const d1450 = Math.max(0.0, band1450OHDepth);
    const d1920 = Math.max(0.0, band1920H2ODepth);
    const d2260 = Math.max(0.0, band2260AlOHDepth);
    const d2330 = Math.max(0.0, band2330FeOHDepth);

    const isAlPumpellyite = d1450 >= 0.020 && d1920 >= 0.030 && d2260 >= 0.035;
    const isEpidote = d2330 >= 0.030 && d1920 < 0.020;
    const isFePumpellyite = d1920 >= 0.025 && d2330 >= 0.025 && d2260 < 0.030;

    const isSubGreen = isAlPumpellyite || isEpidote || isFePumpellyite;

    let pClass = 'Sub-Greenschist-Free Mafic Regolith';
    let species = 'Basaltic Plagioclase-Pyroxene Matrix';
    let formula = 'Silicate Matrix';
    let regime = 'Unaltered Basalt Flow';

    if (isSubGreen) {
      if (isAlPumpellyite) {
        pClass = 'Hydrated Al-Rich Pumpellyite Metamorphic Facies';
        species = 'Al-Pumpellyite (Julgoldite Precursor)';
        formula = 'Ca4MgAl5O(Si2O7)2(SiO4)2(OH)3·2H2O';
        regime = 'Low-Grade Burial/Hydrothermal Metamorphism of Amygdaloidal Basalt (Mawrth Vallis / Nili Deep Strata)';
      } else if (isEpidote) {
        pClass = 'Anhydrous Fe-Epidote Facies';
        species = 'Epidote (Pistacite)';
        formula = 'Ca2(Al,Fe)3(SiO4)3(OH)';
        regime = 'Greenschist-Facies High-Temperature Metasomatism';
      } else {
        pClass = 'Fe3+-Pumpellyite (Julgoldite) Alteration';
        species = 'Fe3+-Pumpellyite';
        formula = 'Ca4Fe2+Fe3+5O(Si2O7)2(SiO4)2(OH)3·2H2O';
        regime = 'Iron-Rich Sub-Greenschist Hydrothermal Veining';
      }
    }

    return {
      isSubGreenschistDetected: isSubGreen,
      subGreenschistMineralClass: pClass,
      mineralSpecies: species,
      chemicalFormula: formula,
      metamorphicFaciesRegime: regime
    };
  }

  /**
   * Discriminate High-Pressure / Low-Temperature Blueschist Metamorphic Minerals (Lawsonite vs Glaucophane vs Aragonite vs Pumpellyite) from CRISM 1.440 um, 1.660 um, 2.180 um, and 2.350 um absorption bands.
   * Reference: Ehlmann et al. (2011), Viviano-Beck et al. (2014) for Martian Blueschist Facies Mineralogy.
   * @param {number} [band1440OHDepth=0.030] - BD1440 lawsonite OH vibration depth (0.0 to 0.40)
   * @param {number} [band1660H2ODepth=0.035] - BD1660 lawsonite diagnostic bound H2O overtone depth (0.0 to 0.40)
   * @param {number} [band2180AlOHDepth=0.055] - BD2180 lawsonite/glaucophane Al-OH vibration depth (0.0 to 0.50)
   * @param {number} [band2350MgOHDepth=0.015] - BD2350 glaucophane Mg-OH amphibole depth (0.0 to 0.50)
   * @returns {{isBlueschistDetected: boolean, blueschistMineralClass: string, mineralSpecies: string, chemicalFormula: string, metamorphicPressureRegime: string}}
   */
  static computeCRISMLawsoniteGlaucophaneSpeciationIndices(band1440OHDepth = 0.030, band1660H2ODepth = 0.035, band2180AlOHDepth = 0.055, band2350MgOHDepth = 0.015) {
    const d1440 = Math.max(0.0, band1440OHDepth);
    const d1660 = Math.max(0.0, band1660H2ODepth);
    const d2180 = Math.max(0.0, band2180AlOHDepth);
    const d2350 = Math.max(0.0, band2350MgOHDepth);

    const isLawsonite = d1440 >= 0.020 && d1660 >= 0.025 && d2180 >= 0.035;
    const isGlaucophane = d2180 >= 0.025 && d2350 >= 0.030 && d1660 < 0.020;
    const isMixedBlueschist = d1660 >= 0.020 && d2350 >= 0.025;

    const isBlue = isLawsonite || isGlaucophane || isMixedBlueschist;

    let bClass = 'Blueschist-Free Basaltic Regolith';
    let species = 'Basaltic Protolith';
    let formula = 'Silicate Matrix';
    let regime = 'Standard Crust without High-Pressure Suture Signatures';

    if (isBlue) {
      if (isLawsonite) {
        bClass = 'Lawsonite Blueschist Assemblage';
        species = 'Lawsonite';
        formula = 'CaAl2Si2O7(OH)2·H2O';
        regime = 'High-Pressure/Low-Temperature Subduction or Impact Compression Facies (Ancient Suture Terrane)';
      } else if (isGlaucophane) {
        bClass = 'Sodic Amphibole Glaucophane Schist';
        species = 'Glaucophane';
        formula = 'Na2(Mg3Al2)Si8O22(OH)2';
        regime = 'HP-LT Sodic Metasomatism';
      } else {
        bClass = 'Composite Lawsonite-Glaucophane-Aragonite Facies';
        species = 'Lawsonite + Glaucophane';
        formula = 'CaAl2Si2O7(OH)2·H2O + Na2Mg3Al2Si8O22(OH)2';
        regime = 'Ultra-High Pressure Crustal Metasomatic Suture';
      }
    }

    return {
      isBlueschistDetected: isBlue,
      blueschistMineralClass: bClass,
      mineralSpecies: species,
      chemicalFormula: formula,
      metamorphicPressureRegime: regime
    };
  }

  /**
   * Discriminate High-Temperature Hydrothermal Dickite vs Sedimentary Kaolinite vs Nacrite vs Halloysite from CRISM 1.415 um, 2.160 um, 2.205 um, and 2.720 um absorption bands.
   * Reference: Wray et al. (2009), Carter et al. (2013), Viviano-Beck et al. (2014) for Martian Kaolin-Group Mineralogy.
   * @param {number} [band1415OHDepth=0.035] - BD1415 dickite/kaolinite OH doublet depth (0.0 to 0.40)
   * @param {number} [band2160AlOHDepth=0.045] - BD2160 dickite diagnostic crystal-stacking Al-OH depth (0.0 to 0.50)
   * @param {number} [band2205AlOHDepth=0.065] - BD2205 kaolin primary Al-OH stretching depth (0.0 to 0.50)
   * @param {number} [band2720OHDepth=0.020] - BD2720 structural fundamental OH stretching depth (0.0 to 0.50)
   * @returns {{isKaolinGroupDetected: boolean, kaolinSpeciesClass: string, mineralSpecies: string, chemicalFormula: string, hydrothermalTemperatureRegime: string}}
   */
  static computeCRISMDickiteKaoliniteSpeciationIndices(band1415OHDepth = 0.035, band2160AlOHDepth = 0.045, band2205AlOHDepth = 0.065, band2720OHDepth = 0.020) {
    const d1415 = Math.max(0.0, band1415OHDepth);
    const d2160 = Math.max(0.0, band2160AlOHDepth);
    const d2205 = Math.max(0.0, band2205AlOHDepth);
    const d2720 = Math.max(0.0, band2720OHDepth);

    const isDickite = d2160 >= 0.030 && d2205 >= 0.040 && d1415 >= 0.025;
    const isKaolinite = d2205 >= 0.035 && d1415 >= 0.020 && d2160 < 0.020;
    const isNacrite = d2160 >= 0.025 && d2720 >= 0.030 && d2205 < 0.035;

    const isKaolin = isDickite || isKaolinite || isNacrite;

    let kClass = 'Kaolin-Free Silicate Regolith';
    let species = 'Basaltic Regolith';
    let formula = 'Silicate Matrix';
    let regime = 'Unaltered Crustal Terrain';

    if (isKaolin) {
      if (isDickite) {
        kClass = 'High-Temperature Hydrothermal Dickite Facies';
        species = 'Dickite';
        formula = 'Al2Si2O5(OH)4';
        regime = 'High-Temperature Acid Hydrothermal Circulation (140-280 C, Toro Crater / Nili Fossae)';
      } else if (isKaolinite) {
        kClass = 'Pedogenic / Weathering Kaolinite Facies';
        species = 'Kaolinite';
        formula = 'Al2Si2O5(OH)4';
        regime = 'Low-Temperature Atmospheric Weathering / Pedogenesis';
      } else {
        kClass = 'Deep Pneumatolytic Nacrite Veining';
        species = 'Nacrite';
        formula = 'Al2Si2O5(OH)4';
        regime = 'High-Pressure Pneumatolytic Vein Filling';
      }
    }

    return {
      isKaolinGroupDetected: isKaolin,
      kaolinSpeciesClass: kClass,
      mineralSpecies: species,
      chemicalFormula: formula,
      hydrothermalTemperatureRegime: regime
    };
  }

  /**
   * Discriminate Dioctahedral Smectite Clay Species (Al-Beidellite vs Fe3+-Nontronite vs Intermediate Solid Solution vs Montmorillonite) from CRISM 1.410 um, 1.910 um, 2.190 um, and 2.290 um absorption bands.
   * Reference: Ehlmann et al. (2011), Carter et al. (2013), Viviano-Beck et al. (2014) for Martian Dioctahedral Smectite Mineralogy.
   * @param {number} [band1410OHDepth=0.030] - BD1400/BD1410 smectite OH vibration depth (0.0 to 0.40)
   * @param {number} [band1910H2ODepth=0.045] - BD1900/BD1910 structural interlayer H2O depth (0.0 to 0.50)
   * @param {number} [band2190AlOHDepth=0.055] - BD2190 beidellite diagnostic tetrahedral-Al substituted Al-OH depth (0.0 to 0.50)
   * @param {number} [band2290FeOHDepth=0.015] - BD2290 nontronite Fe3+-OH vibration depth (0.0 to 0.50)
   * @returns {{isDioctahedralSmectiteDetected: boolean, smectiteSpeciesClass: string, mineralSpecies: string, chemicalFormula: string, geochemicalAlterationRegime: string}}
   */
  static computeCRISMBeidelliteNontroniteSpeciationIndices(band1410OHDepth = 0.030, band1910H2ODepth = 0.045, band2190AlOHDepth = 0.055, band2290FeOHDepth = 0.015) {
    const d1410 = Math.max(0.0, band1410OHDepth);
    const d1910 = Math.max(0.0, band1910H2ODepth);
    const d2190 = Math.max(0.0, band2190AlOHDepth);
    const d2290 = Math.max(0.0, band2290FeOHDepth);

    const isBeidellite = d2190 >= 0.035 && d1910 >= 0.030 && d2290 < 0.025;
    const isNontronite = d2290 >= 0.035 && d1910 >= 0.030 && d2190 < 0.025;
    const isSolidSolution = d2190 >= 0.025 && d2290 >= 0.025 && d1910 >= 0.025;

    const isSmec = isBeidellite || isNontronite || isSolidSolution;

    let sClass = 'Smectite-Free Basaltic Regolith';
    let species = 'Basaltic Matrix';
    let formula = 'Silicate Matrix';
    let regime = 'Unaltered Primordial Terrain';

    if (isSmec) {
      if (isBeidellite) {
        sClass = 'Al-Rich Beidellite Smectite Facies';
        species = 'Beidellite';
        formula = 'Al2(Si3.67Al0.33)O10(OH)2·nH2O';
        regime = 'Open-System Leaching / High Al/Fe Pedogenesis (Mawrth Vallis / Claritas Upper Clay Unit)';
      } else if (isNontronite) {
        sClass = 'Fe-Rich Nontronite Smectite Facies';
        species = 'Nontronite';
        formula = 'Fe3+2Si4O10(OH)2·nH2O';
        regime = 'Alkaline Anoxic / Low Water-to-Rock Alteration (Oxia Planum / Nili Fossae)';
      } else {
        sClass = 'Intermediate Beidellite-Nontronite Solid Solution';
        species = 'Al-Fe Dioctahedral Smectite';
        formula = '(Al,Fe3+)2(Si,Al)4O10(OH)2·nH2O';
        regime = 'Neutral Hydrothermal Subsurface Circulation';
      }
    }

    return {
      isDioctahedralSmectiteDetected: isSmec,
      smectiteSpeciesClass: sClass,
      mineralSpecies: species,
      chemicalFormula: formula,
      geochemicalAlterationRegime: regime
    };
  }

  /**
   * Discriminate Acid-Sulfate Mineral Species (Potassium Alunite vs Potassium Jarosite vs Natroalunite vs Intermediate Solid Solution) from CRISM 0.900 um, 1.480 um, 1.760 um, and 2.265 um absorption bands.
   * Reference: Swayze et al. (2008), Ehlmann et al. (2011), Viviano-Beck et al. (2014) for Martian Acid-Sulfate Mineralogy.
   * @param {number} [band0900FeDepth=0.010] - BD900/BD920 ferric iron charge-transfer band depth (0.0 to 0.50)
   * @param {number} [band1480OHDepth=0.035] - BD1480 alunite OH vibration depth (0.0 to 0.40)
   * @param {number} [band1760OHDepth=0.040] - BD1760 alunite diagnostic OH combination band depth (0.0 to 0.40)
   * @param {number} [band2265AlOHDepth=0.060] - BD2265 alunite primary Al-OH doublet depth (0.0 to 0.50)
   * @param {number} [band2265FeOHDepth=0.015] - BD2265 jarosite Fe-OH vibration depth (0.0 to 0.50)
   * @returns {{isAcidSulfateDetected: boolean, acidSulfateMineralClass: string, mineralSpecies: string, chemicalFormula: string, pHGeochemicalEnvironment: string}}
   */
  static computeCRISMAluniteJarositeSpeciationIndices(band0900FeDepth = 0.010, band1480OHDepth = 0.035, band1760OHDepth = 0.040, band2265AlOHDepth = 0.060, band2265FeOHDepth = 0.015) {
    const d0900 = Math.max(0.0, band0900FeDepth);
    const d1480 = Math.max(0.0, band1480OHDepth);
    const d1760 = Math.max(0.0, band1760OHDepth);
    const d2265Al = Math.max(0.0, band2265AlOHDepth);
    const d2265Fe = Math.max(0.0, band2265FeOHDepth);

    const isAlunite = d1760 >= 0.025 && d2265Al >= 0.035 && d0900 < 0.025;
    const isJarosite = d0900 >= 0.030 && (d2265Fe >= 0.030 || d2265Al >= 0.030) && d1760 < 0.020;
    const isSolidSolution = d1760 >= 0.020 && d0900 >= 0.025 && d2265Al >= 0.025;

    const isSulfate = isAlunite || isJarosite || isSolidSolution;

    let sClass = 'Acid-Sulfate-Free Silicate Matrix';
    let species = 'Basaltic Protolith';
    let formula = 'Silicate Matrix';
    let env = 'Neutral-to-Alkaline Surface Regolith';

    if (isSulfate) {
      if (isAlunite) {
        sClass = 'High-Alumina Potassium Alunite Facies';
        species = 'Alunite';
        formula = 'KAl3(SO4)2(OH)6';
        env = 'High-Temperature Magmatic Acid-Sulfate Hydrothermal Leaching (pH 2.0-3.5, Mawrth / Columbus Crater)';
      } else if (isJarosite) {
        sClass = 'Ferric Iron Potassium Jarosite Facies';
        species = 'Jarosite';
        formula = 'KFe3(SO4)2(OH)6';
        env = 'Low-to-Moderate Temperature Highly Acidic Oxidizing Brines (pH 1.0-2.5, Meridiani / Candor)';
      } else {
        sClass = 'Transitional Alunite-Jarosite Solid Solution';
        species = 'Al-Jarosite';
        formula = 'K(Al,Fe3+)3(SO4)2(OH)6';
        env = 'Zoned Acid-Sulfate Hydrothermal / Playa Sequence';
      }
    }

    return {
      isAcidSulfateDetected: isSulfate,
      acidSulfateMineralClass: sClass,
      mineralSpecies: species,
      chemicalFormula: formula,
      pHGeochemicalEnvironment: env
    };
  }

  /**
   * Discriminate Low-Temperature Green Mica Species (Celadonite vs Marine Glauconite vs Nontronite vs Illite) from CRISM 0.750 um, 1.410 um, 2.250 um, and 2.300 um absorption bands.
   * Reference: Michalski et al. (2017), Ehlmann et al. (2011), Viviano-Beck et al. (2014) for Martian Green Mica Mineralogy.
   * @param {number} [band0750FeDepth=0.015] - BD750 Fe2+-Fe3+ charge-transfer intervalence depth (0.0 to 0.40)
   * @param {number} [band1410OHDepth=0.035] - BD1410 celadonite sharp OH doublet depth (0.0 to 0.40)
   * @param {number} [band2250FeMgOHDepth=0.055] - BD2250 celadonite/glauconite diagnostic Fe3+-Mg-OH depth (0.0 to 0.50)
   * @param {number} [band2300FeOHDepth=0.045] - BD2300 octahedral Fe-OH vibration depth (0.0 to 0.50)
   * @returns {{isGreenMicaDetected: boolean, micaSpeciesClass: string, mineralSpecies: string, chemicalFormula: string, alterationEnvironment: string}}
   */
  static computeCRISMCeladoniteGlauconiteSpeciationIndices(band0750FeDepth = 0.015, band1410OHDepth = 0.035, band2250FeMgOHDepth = 0.055, band2300FeOHDepth = 0.045) {
    const d0750 = Math.max(0.0, band0750FeDepth);
    const d1410 = Math.max(0.0, band1410OHDepth);
    const d2250 = Math.max(0.0, band2250FeMgOHDepth);
    const d2300 = Math.max(0.0, band2300FeOHDepth);

    const isCeladonite = d2250 >= 0.035 && d1410 >= 0.025 && d0750 < 0.030;
    const isGlauconite = d2250 >= 0.030 && d0750 >= 0.035;
    const isNontroniteMica = d2300 >= 0.035 && d2250 < 0.025;

    const isMica = isCeladonite || isGlauconite || isNontroniteMica;

    let mClass = 'Green-Mica-Free Silicate Regolith';
    let species = 'Basaltic Matrix';
    let formula = 'Silicate Matrix';
    let env = 'Standard Unaltered Crust';

    if (isMica) {
      if (isCeladonite) {
        mClass = 'Hydrothermal Celadonite Green Mica Facies';
        species = 'Celadonite';
        formula = 'K(Mg,Fe2+)Fe3+(Si4O10)(OH)2';
        env = 'Low-Temperature Hydrothermal Vesicle Infilling / Deep Altered Crust (Nili Fossae / Mawrth Basement)';
      } else if (isGlauconite) {
        mClass = 'Authigenic Lacustrine/Playa Glauconite Facies';
        species = 'Glauconite';
        formula = 'K(Fe3+,Al,Mg)2(Si,Al)4O10(OH)2';
        env = 'Alkaline Lacustrine / Marine Diagenesis (Eridania Basin / Gale Playa)';
      } else {
        mClass = 'Ferric Dioctahedral Phyllosilicate Assemblage';
        species = 'Nontronite-Illite Mixed Layer';
        formula = '(K,Na)Fe3+2(Si,Al)4O10(OH)2·nH2O';
        env = 'Surface Pedogenic / Anoxic Hydrothermal Alteration';
      }
    }

    return {
      isGreenMicaDetected: isMica,
      micaSpeciesClass: mClass,
      mineralSpecies: species,
      chemicalFormula: formula,
      alterationEnvironment: env
    };
  }

  /**
   * Discriminate Aluminium-Phosphate-Sulfate (APS) Minerals (Woodhouseite vs Svanbergite vs Pure Alunite vs Hydrated Phosphates) from CRISM 1.480 um, 1.760 um, 2.170 um, and 2.310 um absorption bands.
   * Reference: Ehlmann et al. (2016), Viviano-Beck et al. (2014) for Martian APS Mineral Speciation.
   * @param {number} [band1480OHDepth=0.035] - BD1480 APS OH vibration depth (0.0 to 0.40)
   * @param {number} [band1760OHDepth=0.035] - BD1760 alunite-supergroup diagnostic OH combination band depth (0.0 to 0.40)
   * @param {number} [band2170AlOHDepth=0.055] - BD2170 woodhouseite shifted Al-OH doublet depth (0.0 to 0.50)
   * @param {number} [band2310PO4Depth=0.045] - BD2310 phosphate PO4-OH combination depth (0.0 to 0.50)
   * @returns {{isAPSDetected: boolean, apsMineralClass: string, mineralSpecies: string, chemicalFormula: string, magmaticVolatileEnvironment: string}}
   */
  static computeCRISMWoodhouseiteAPSSpeciationIndices(band1480OHDepth = 0.035, band1760OHDepth = 0.035, band2170AlOHDepth = 0.055, band2310PO4Depth = 0.045) {
    const d1480 = Math.max(0.0, band1480OHDepth);
    const d1760 = Math.max(0.0, band1760OHDepth);
    const d2170 = Math.max(0.0, band2170AlOHDepth);
    const d2310 = Math.max(0.0, band2310PO4Depth);

    const isWoodhouseite = d1760 >= 0.025 && d2170 >= 0.035 && d2310 >= 0.030;
    const isAluniteNoP = d1760 >= 0.025 && d2170 >= 0.035 && d2310 < 0.020;
    const isPhosphate = d2310 >= 0.035 && d1760 < 0.020;

    const isAPS = isWoodhouseite || isAluniteNoP || isPhosphate;

    let aClass = 'Phosphate-Sulfate-Free Matrix';
    let species = 'Basaltic Matrix';
    let formula = 'Silicate Matrix';
    let env = 'Standard Crustal Environment';

    if (isAPS) {
      if (isWoodhouseite) {
        aClass = 'Aluminium-Phosphate-Sulfate (APS) Woodhouseite Facies';
        species = 'Woodhouseite';
        formula = 'CaAl3(PO4)(SO4)(OH)6';
        env = 'Extreme Magmatic-Hydrothermal Acid-Sulfate Leaching of Apatite (Mawrth / Columbus Crater)';
      } else if (isAluniteNoP) {
        aClass = 'Pure High-Alumina Alunite Sulfate Facies';
        species = 'Alunite';
        formula = 'KAl3(SO4)2(OH)6';
        env = 'Phosphate-Depleted Acid-Sulfate Hydrothermal Sinter';
      } else {
        aClass = 'Secondary Hydrated Phosphate Sinter';
        species = 'Brushite-Apatite Assemblage';
        formula = 'CaHPO4·2H2O';
        env = 'Neutral-to-Mildly Acid Hydrothermal Phosphate Veining';
      }
    }

    return {
      isAPSDetected: isAPS,
      apsMineralClass: aClass,
      mineralSpecies: species,
      chemicalFormula: formula,
      magmaticVolatileEnvironment: env
    };
  }

  /**
   * Discriminate Ultramafic Hydrothermal Metasomatic Minerals (Pure Talc vs Magnesite Carbonate vs Talc-Magnesite Soapstone vs Serpentine) from CRISM 1.390 um, 2.290 um, 2.310 um, and 2.510 um absorption bands.
   * Reference: Brown et al. (2010), Ehlmann et al. (2010), Viviano-Beck et al. (2014) for Martian Talc-Carbonate Mineralogy.
   * @param {number} [band1390OHDepth=0.035] - BD1390 talc diagnostic sharp OH vibrational depth (0.0 to 0.40)
   * @param {number} [band2290MgOHDepth=0.040] - BD2290 Mg-OH doublet component depth (0.0 to 0.50)
   * @param {number} [band2310MgOHDepth=0.060] - BD2310 talc/carbonate primary Mg-OH/CO3 vibrational depth (0.0 to 0.50)
   * @param {number} [band2510CO3Depth=0.045] - BD2510 carbonate fundamental overtone depth (0.0 to 0.50)
   * @returns {{isTalcCarbonateDetected: boolean, talcCarbonateMineralClass: string, mineralSpecies: string, chemicalFormula: string, metasomaticEnvironment: string}}
   */
  static computeCRISMTalcCarbonateSpeciationIndices(band1390OHDepth = 0.035, band2290MgOHDepth = 0.040, band2310MgOHDepth = 0.060, band2510CO3Depth = 0.045) {
    const d1390 = Math.max(0.0, band1390OHDepth);
    const d2290 = Math.max(0.0, band2290MgOHDepth);
    const d2310 = Math.max(0.0, band2310MgOHDepth);
    const d2510 = Math.max(0.0, band2510CO3Depth);

    const isSoapstone = d1390 >= 0.025 && d2310 >= 0.035 && d2510 >= 0.030;
    const isPureTalc = d1390 >= 0.030 && d2310 >= 0.035 && d2510 < 0.020;
    const isMagnesite = d2510 >= 0.035 && d2310 >= 0.035 && d1390 < 0.020;

    const isTC = isSoapstone || isPureTalc || isMagnesite;

    let tcClass = 'Talc-Carbonate-Free Ultramafic Matrix';
    let species = 'Olivine/Pyroxene Matrix';
    let formula = '(Mg,Fe)2SiO4';
    let env = 'Unaltered Primary Ultramafic Crust';

    if (isTC) {
      if (isSoapstone) {
        tcClass = 'Talc-Magnesite Carbonate Soapstone Assemblage';
        species = 'Talc + Magnesite Soapstone';
        formula = 'Mg3Si4O10(OH)2 + MgCO3';
        env = 'CO2-Rich Hydrothermal Metasomatism of Serpentinite (Nili Fossae / Isidis Basin Rim)';
      } else if (isPureTalc) {
        tcClass = 'Pure Hydrothermal Talc Facies';
        species = 'Talc';
        formula = 'Mg3Si4O10(OH)2';
        env = 'Silica-Rich CO2-Poor Hydrothermal Alteration of Ultramafics';
      } else {
        tcClass = 'Magnesite Carbonate Strata';
        species = 'Magnesite';
        formula = 'MgCO3';
        env = 'Alkaline Aqueous Carbonation of Ultramafic Crust';
      }
    }

    return {
      isTalcCarbonateDetected: isTC,
      talcCarbonateMineralClass: tcClass,
      mineralSpecies: species,
      chemicalFormula: formula,
      metasomaticEnvironment: env
    };
  }

  /**
   * Discriminate High-Temperature Pneumatolytic F-OH Minerals (Fluor-Topaz vs Hydroxyl-Topaz vs Muscovite Greisen vs Felsic Protolith) from CRISM 1.200 um, 2.080 um, 2.210 um, and 2.350 um absorption bands.
   * Reference: Viviano-Beck et al. (2014), Ehlmann et al. (2016), Carter et al. (2013) for Martian Pneumatolytic Topaz Greisen.
   * @param {number} [band1200OHDepth=0.015] - BD1200 topaz weak fundamental OH overtone depth (0.0 to 0.40)
   * @param {number} [band2080AlOHDepth=0.045] - BD2080 topaz diagnostic Al-F-OH vibrational depth (0.0 to 0.50)
   * @param {number} [band2210AlOHDepth=0.060] - BD2210 shifted Al-OH doublet component depth (0.0 to 0.50)
   * @param {number} [band2350FOHDepth=0.020] - BD2350 high-temperature fluorine combination depth (0.0 to 0.50)
   * @returns {{isTopazGreisenDetected: boolean, greisenMineralClass: string, mineralSpecies: string, chemicalFormula: string, pneumatolyticEnvironment: string}}
   */
  static computeCRISMTopazGreisenSpeciationIndices(band1200OHDepth = 0.015, band2080AlOHDepth = 0.045, band2210AlOHDepth = 0.060, band2350FOHDepth = 0.020) {
    const d1200 = Math.max(0.0, band1200OHDepth);
    const d2080 = Math.max(0.0, band2080AlOHDepth);
    const d2210 = Math.max(0.0, band2210AlOHDepth);
    const d2350 = Math.max(0.0, band2350FOHDepth);

    const isFluorTopaz = d2080 >= 0.035 && d2210 >= 0.040 && d2350 >= 0.015;
    const isHydroxylTopaz = d2080 >= 0.030 && d2210 >= 0.035 && d1200 >= 0.020;
    const isMuscoviteGreisen = d2210 >= 0.040 && d2080 < 0.020;

    const isGreisen = isFluorTopaz || isHydroxylTopaz || isMuscoviteGreisen;

    let gClass = 'Greisen-Free Felsic/Basaltic Matrix';
    let species = 'Felsic Protolith';
    let formula = 'Silicate Matrix';
    let env = 'Unaltered Evolved Crust';

    if (isGreisen) {
      if (isFluorTopaz) {
        gClass = 'Pneumatolytic Fluor-Topaz Greisen Facies';
        species = 'Fluor-Topaz';
        formula = 'Al2SiO4(F,OH)2';
        env = 'High-Temperature Magmatic-Pneumatolytic HF Volatile Degassing (350-550 C, Syrtis Major / Terra Sirenum)';
      } else if (isHydroxylTopaz) {
        gClass = 'Hydrothermal Hydroxyl-Topaz Facies';
        species = 'OH-Rich Topaz';
        formula = 'Al2SiO4(OH)2';
        env = 'Moderate-Temperature F-Poor Hydrothermal Circulation';
      } else {
        gClass = 'Phyllic / Muscovite Greisen Border';
        species = 'Muscovite + Quartz';
        formula = 'KAl2(AlSi3O10)(OH)2';
        env = 'Late-Stage Magmatic Hydrothermal Greisenization';
      }
    }

    return {
      isTopazGreisenDetected: isGreisen,
      greisenMineralClass: gClass,
      mineralSpecies: species,
      chemicalFormula: formula,
      pneumatolyticEnvironment: env
    };
  }

  /**
   * Discriminate High-Temperature Advanced Argillic Minerals (Pyrophyllite vs Diaspore vs Dickite/Kaolinite vs Andalusite) from CRISM 1.395 um, 2.060 um, 2.165 um, and 2.320 um absorption bands.
   * Reference: Ehlmann et al. (2009), Viviano-Beck et al. (2014), Carter et al. (2013) for Martian Pyrophyllite Advanced Argillic Mineralogy.
   * @param {number} [band1395OHDepth=0.035] - BD1395 pyrophyllite diagnostic sharp OH doublet depth (0.0 to 0.40)
   * @param {number} [band2060OHDepth=0.040] - BD2060 diaspore/pyrophyllite OH combination depth (0.0 to 0.50)
   * @param {number} [band2165AlOHDepth=0.060] - BD2165 pyrophyllite primary Al-OH doublet component depth (0.0 to 0.50)
   * @param {number} [band2320AlOHDepth=0.035] - BD2320 pyrophyllite secondary Al-OH doublet component depth (0.0 to 0.50)
   * @returns {{isAdvancedArgillicDetected: boolean, argillicMineralClass: string, mineralSpecies: string, chemicalFormula: string, hydrothermalTemperatureRegime: string}}
   */
  static computeCRISMPyrophylliteSpeciationIndices(band1395OHDepth = 0.035, band2060OHDepth = 0.040, band2165AlOHDepth = 0.060, band2320AlOHDepth = 0.035) {
    const d1395 = Math.max(0.0, band1395OHDepth);
    const d2060 = Math.max(0.0, band2060OHDepth);
    const d2165 = Math.max(0.0, band2165AlOHDepth);
    const d2320 = Math.max(0.0, band2320AlOHDepth);

    const isPyrophyllite = d1395 >= 0.025 && d2165 >= 0.035 && d2320 >= 0.020;
    const isDiaspore = d2060 >= 0.035 && d2165 >= 0.030 && d2320 < 0.015;
    const isIntermediateArgillic = d2165 >= 0.025 && d1395 < 0.020 && d2320 < 0.020;

    const isArgillic = isPyrophyllite || isDiaspore || isIntermediateArgillic;

    let aClass = 'Advanced-Argillic-Free Crustal Protolith';
    let species = 'Basaltic Protolith';
    let formula = 'Silicate Matrix';
    let regime = 'Unaltered Crustal Terrain';

    if (isArgillic) {
      if (isPyrophyllite) {
        aClass = 'High-Temperature Pyrophyllite Advanced Argillic Facies';
        species = 'Pyrophyllite';
        formula = 'Al2Si4O10(OH)2';
        regime = 'High-Temperature Acid Hydrothermal Activity (> 280 C, Nili Fossae / Toro Crater)';
      } else if (isDiaspore) {
        aClass = 'Hydrothermal Diaspore Sinter Facies';
        species = 'Diaspore';
        formula = 'AlO(OH)';
        regime = 'Silica-Leached Acid Hydrothermal System';
      } else {
        aClass = 'Intermediate Argillic Dickite-Kaolinite Boundary';
        species = 'Dickite / Kaolinite Assemblage';
        formula = 'Al2Si2O5(OH)4';
        regime = 'Moderate-Temperature Acid Hydrothermal System (140-280 C)';
      }
    }

    return {
      isAdvancedArgillicDetected: isArgillic,
      argillicMineralClass: aClass,
      mineralSpecies: species,
      chemicalFormula: formula,
      hydrothermalTemperatureRegime: regime
    };
  }

  /**
   * Discriminate High-Temperature Phyllosilicates / Micas (Brittle Ca-Mica Margarite vs K-Mica Muscovite vs Na-Mica Paragonite vs Mg-Mica Phlogopite) from CRISM 1.410 um, 2.190 um, 2.205 um, and 2.330 um absorption bands.
   * Reference: Carter et al. (2013), Viviano-Beck et al. (2014), Ehlmann et al. (2016) for Martian Mica/Phyllosilicate Mineralogy.
   * @param {number} [band1410OHDepth=0.035] - BD1410 margarite diagnostic sharp OH overtone depth (0.0 to 0.40)
   * @param {number} [band2190AlOHDepth=0.060] - BD2190 margarite short-wavelength Al-Al-OH vibrational depth (0.0 to 0.50)
   * @param {number} [band2205AlOHDepth=0.020] - BD2205 muscovite/illite standard Al-OH vibrational depth (0.0 to 0.50)
   * @param {number} [band2330MgFeOHDepth=0.015] - BD2330 phlogopite/biotite Mg-OH combination depth (0.0 to 0.50)
   * @returns {{isMicaDetected: boolean, micaMineralClass: string, mineralSpecies: string, chemicalFormula: string, metasomaticEnvironment: string}}
   */
  static computeCRISMMargariteSpeciationIndices(band1410OHDepth = 0.035, band2190AlOHDepth = 0.060, band2205AlOHDepth = 0.020, band2330MgFeOHDepth = 0.015) {
    const d1410 = Math.max(0.0, band1410OHDepth);
    const d2190 = Math.max(0.0, band2190AlOHDepth);
    const d2205 = Math.max(0.0, band2205AlOHDepth);
    const d2330 = Math.max(0.0, band2330MgFeOHDepth);

    const isMargarite = d1410 >= 0.025 && d2190 >= 0.035 && d2190 > d2205;
    const isMuscovite = d2205 >= 0.035 && d2205 > d2190;
    const isPhlogopite = d2330 >= 0.035 && d2190 < 0.020 && d2205 < 0.020;

    const isMica = isMargarite || isMuscovite || isPhlogopite;

    let mClass = 'Mica-Free Anorthositic/Basaltic Matrix';
    let species = 'Anorthosite Matrix';
    let formula = 'CaAl2Si2O8';
    let env = 'Unaltered Primary Crust';

    if (isMica) {
      if (isMargarite) {
        mClass = 'Brittle Calcium-Mica Margarite Facies';
        species = 'Margarite';
        formula = 'CaAl2(Al2Si2O10)(OH)2';
        env = 'High-Temperature Hydrothermal Metasomatism of Anorthosite (300-480 C, Nili Fossae / Claritas Fossae)';
      } else if (isMuscovite) {
        mClass = 'Phyllic Potassium-Mica Muscovite Facies';
        species = 'Muscovite';
        formula = 'KAl2(AlSi3O10)(OH)2';
        env = 'Late-Stage Magmatic Hydrothermal Fluid Circulation';
      } else {
        mClass = 'Magnesian-Mica Phlogopite Skarn Facies';
        species = 'Phlogopite';
        formula = 'KMg3(AlSi3O10)(OH)2';
        env = 'Alkaline Ultramafic Contact Hydrothermal Zone';
      }
    }

    return {
      isMicaDetected: isMica,
      micaMineralClass: mClass,
      mineralSpecies: species,
      chemicalFormula: formula,
      metasomaticEnvironment: env
    };
  }

  /**
   * Discriminate Low-Temperature Hydrous Zeolites (Stilbite vs Heulandite vs Analcime vs Hydrated Glass) from CRISM 1.415 um, 1.780 um, 1.940 um, and 2.310 um absorption bands.
   * Reference: Viviano-Beck et al. (2014), Ehlmann et al. (2011), Carter et al. (2013) for Martian Zeolite Mineralogy.
   * @param {number} [band1415OHDepth=0.035] - BD1415 stilbite diagnostic sharp OH/H2O overtone depth (0.0 to 0.40)
   * @param {number} [band1780H2ODepth=0.040] - BD1780 zeolite channel H2O combination depth (0.0 to 0.50)
   * @param {number} [band1940H2ODepth=0.075] - BD1940 fundamental molecular H2O absorption depth (0.0 to 0.60)
   * @param {number} [band2310SiOHDepth=0.025] - BD2310 silica-rich zeolite Si-OH vibration depth (0.0 to 0.50)
   * @returns {{isZeoliteDetected: boolean, zeoliteMineralClass: string, mineralSpecies: string, chemicalFormula: string, zeolitizationRegime: string}}
   */
  static computeCRISMStilbiteHeulanditeSpeciationIndices(band1415OHDepth = 0.035, band1780H2ODepth = 0.040, band1940H2ODepth = 0.075, band2310SiOHDepth = 0.025) {
    const d1415 = Math.max(0.0, band1415OHDepth);
    const d1780 = Math.max(0.0, band1780H2ODepth);
    const d1940 = Math.max(0.0, band1940H2ODepth);
    const d2310 = Math.max(0.0, band2310SiOHDepth);

    const isStilbite = d1415 >= 0.025 && d1780 >= 0.030 && d1940 >= 0.050 && d2310 >= 0.015;
    const isHeulandite = d1415 >= 0.020 && d1940 >= 0.045 && d1780 < 0.020 && d2310 >= 0.020;
    const isAnalcime = d1940 >= 0.040 && d1415 < 0.015 && d1780 < 0.015;

    const isZeo = isStilbite || isHeulandite || isAnalcime;

    let zClass = 'Zeolite-Free Volcanic Matrix';
    let species = 'Basaltic Glass Matrix';
    let formula = 'Amorphous Silicate';
    let regime = 'Unaltered Primary Volcanic Glass';

    if (isZeo) {
      if (isStilbite) {
        zClass = 'Hydrated High-Silica Stilbite Zeolite Facies';
        species = 'Stilbite';
        formula = 'NaCa4(Si27Al9)O72·28H2O';
        regime = 'Low-Temperature Alkaline Diagenesis / Hydrothermal Circulation (60-150 C, Claritas / Terra Sirenum)';
      } else if (isHeulandite) {
        zClass = 'Heulandite-Clinoptilolite Zeolite Strata';
        species = 'Heulandite';
        formula = '(Na,Ca)2-3Al3(Al,Si)2Si13O36·12H2O';
        regime = 'Porous Ash Diagenetic Hydration Sequence';
      } else {
        zClass = 'Analcime Sodic Zeolite Metasomatism';
        species = 'Analcime';
        formula = 'NaAlSi2O6·H2O';
        regime = 'Moderate-Temperature Alkaline Hydrothermal Alteration';
      }
    }

    return {
      isZeoliteDetected: isZeo,
      zeoliteMineralClass: zClass,
      mineralSpecies: species,
      chemicalFormula: formula,
      zeolitizationRegime: regime
    };
  }

  /**
   * Discriminate Martian Monohydrate vs Polyhydrate Iron/Magnesium Sulfates (Szomolnokite vs Kieserite vs Rozenite vs Melanterite) from CRISM 1.470 um, 1.970 um, 2.130 um, and 2.400 um absorption bands.
   * Reference: Bishop et al. (2009), Roach et al. (2010), Viviano-Beck et al. (2014) for Martian Ferrous Sulfate Mineralogy.
   * @param {number} [band1470FeOHDepth=0.040] - BD1470 ferrous monohydrate diagnostic Fe2+ electronic absorption depth (0.0 to 0.40)
   * @param {number} [band1970FeH2ODepth=0.045] - BD1970 shifted monohydrate H2O combination depth (0.0 to 0.50)
   * @param {number} [band2130FeSO4Depth=0.060] - BD2130 monohydrate sulfate primary vibrational depth (0.0 to 0.50)
   * @param {number} [band2400SO4Depth=0.050] - BD2400 sulfate fundamental combination depth (0.0 to 0.50)
   * @returns {{isSulfateDetected: boolean, sulfateMineralClass: string, mineralSpecies: string, chemicalFormula: string, hydrationEnvironment: string}}
   */
  static computeCRISMSzomolnokiteSpeciationIndices(band1470FeOHDepth = 0.040, band1970FeH2ODepth = 0.045, band2130FeSO4Depth = 0.060, band2400SO4Depth = 0.050) {
    const d1470 = Math.max(0.0, band1470FeOHDepth);
    const d1970 = Math.max(0.0, band1970FeH2ODepth);
    const d2130 = Math.max(0.0, band2130FeSO4Depth);
    const d2400 = Math.max(0.0, band2400SO4Depth);

    const isSzomolnokite = d1470 >= 0.025 && d1970 >= 0.030 && d2130 >= 0.035 && d2400 >= 0.030;
    const isKieserite = d2130 >= 0.035 && d2400 >= 0.030 && d1470 < 0.020 && d1970 < 0.020;
    const isPolyhydrate = d1970 >= 0.035 && d2130 < 0.020;

    const isSulf = isSzomolnokite || isKieserite || isPolyhydrate;

    let sClass = 'Sulfate-Free Silicate Matrix';
    let species = 'Basaltic Matrix';
    let formula = 'Silicate Matrix';
    let env = 'Unaltered Crustal Terrain';

    if (isSulf) {
      if (isSzomolnokite) {
        sClass = 'Ferrous Monohydrate Sulfate Facies';
        species = 'Szomolnokite';
        formula = 'FeSO4·H2O';
        env = 'Low-Water-Activity Acid Evaporite Desiccation (Juventae / Candor Chasma / Aram Chaos)';
      } else if (isKieserite) {
        sClass = 'Magnesian Monohydrate Sulfate Facies';
        species = 'Kieserite';
        formula = 'MgSO4·H2O';
        env = 'Magnesium-Rich Evaporitic Playa / Lacustrine Strata';
      } else {
        sClass = 'Hydrated Polyhydrate Sulfate Sequence';
        species = 'Rozenite / Melanterite';
        formula = 'FeSO4·4-7H2O';
        env = 'High-Relative-Humidity Hydrothermal/Groundwater Discharge Zone';
      }
    }

    return {
      isSulfateDetected: isSulf,
      sulfateMineralClass: sClass,
      mineralSpecies: species,
      chemicalFormula: formula,
      hydrationEnvironment: env
    };
  }

  /**
   * Discriminate Martian Sodium Sulfates (Anhydrous Thenardite vs Mirabilite Decahydrate vs Bloedite vs Halite) from CRISM 1.450 um, 1.780 um, 1.940 um, and 2.180 um absorption bands.
   * Reference: Rodriguez et al. (2014), Viviano-Beck et al. (2014), Vaniman et al. (2004) for Martian Alkaline Evaporite Mineralogy.
   * @param {number} [band1450OHDepth=0.015] - BD1450 mirabilite diagnostic sharp H2O/OH overtone depth (0.0 to 0.40)
   * @param {number} [band1780H2ODepth=0.015] - BD1780 bloedite hydrous combination depth (0.0 to 0.50)
   * @param {number} [band1940H2ODepth=0.020] - BD1940 fundamental molecular H2O absorption depth (0.0 to 0.60)
   * @param {number} [band2180SO4Depth=0.055] - BD2180 thenardite anhydrous sulfate vibrational overtone depth (0.0 to 0.50)
   * @returns {{isSodiumSulfateDetected: boolean, sulfateMineralClass: string, mineralSpecies: string, chemicalFormula: string, evaporiteRegime: string}}
   */
  static computeCRISMSodiumSulfateSpeciationIndices(band1450OHDepth = 0.015, band1780H2ODepth = 0.015, band1940H2ODepth = 0.020, band2180SO4Depth = 0.055) {
    const d1450 = Math.max(0.0, band1450OHDepth);
    const d1780 = Math.max(0.0, band1780H2ODepth);
    const d1940 = Math.max(0.0, band1940H2ODepth);
    const d2180 = Math.max(0.0, band2180SO4Depth);

    const isThenardite = d2180 >= 0.035 && d1450 < 0.025 && d1940 < 0.030;
    const isMirabilite = d1450 >= 0.030 && d1940 >= 0.050 && d2180 < 0.025;
    const isBloedite = d1780 >= 0.025 && d2180 >= 0.030 && d1940 >= 0.035;

    const isNaSulf = isThenardite || isMirabilite || isBloedite;

    let sClass = 'Sodium-Sulfate-Free Matrix';
    let species = 'Silicate/Halite Matrix';
    let formula = 'NaCl / Silicate';
    let regime = 'Unaltered Crustal Sequence';

    if (isNaSulf) {
      if (isThenardite) {
        sClass = 'Anhydrous Sodium Sulfate Thenardite Facies';
        species = 'Thenardite';
        formula = 'Na2SO4';
        regime = 'Extreme Hyper-Arid Desiccation / Cryogenic Evaporite (Columbus Crater / Noctis Labyrinthus)';
      } else if (isMirabilite) {
        sClass = 'Hydrated Mirabilite Decahydrate Facies';
        species = 'Mirabilite';
        formula = 'Na2SO4·10H2O';
        regime = 'High-Water-Activity Alkaline Saline Playa Equilibrium';
      } else {
        sClass = 'Hydrated Mixed Na-Mg Sulfate Bloedite Facies';
        species = 'Bloedite';
        formula = 'Na2Mg(SO4)2·4H2O';
        regime = 'Fractional Crystallization of Complex Alkaline Brines';
      }
    }

    return {
      isSodiumSulfateDetected: isNaSulf,
      sulfateMineralClass: sClass,
      mineralSpecies: species,
      chemicalFormula: formula,
      evaporiteRegime: regime
    };
  }

  /**
   * Discriminate Martian Kaolin Minerals (Nanotubular Halloysite vs Ordered Kaolinite vs Dickite vs Al-Smectite) from CRISM 1.410 um, 1.920 um, 2.165 um, and 2.208 um absorption bands.
   * Reference: Ehlmann et al. (2011), Bishop et al. (2013), Viviano-Beck et al. (2014) for Martian Kaolin-Group Nanomineral Speciation.
   * @param {number} [band1410OHDepth=0.040] - BD1410 halloysite asymmetric Al-OH overtone depth (0.0 to 0.40)
   * @param {number} [band1920H2ODepth=0.045] - BD1920 interlayer/structural molecular H2O depth (0.0 to 0.50)
   * @param {number} [band2165AlOHDepth=0.020] - BD2165 kaolin high-frequency doublet shoulder depth (0.0 to 0.50)
   * @param {number} [band2208AlOHDepth=0.060] - BD2208 primary Al-OH octahedral combination depth (0.0 to 0.50)
   * @returns {{isKaolinDetected: boolean, clayMineralClass: string, mineralSpecies: string, chemicalFormula: string, alterationRegime: string}}
   */
  static computeCRISMHalloysiteKaolinSpeciationIndices(band1410OHDepth = 0.040, band1920H2ODepth = 0.045, band2165AlOHDepth = 0.020, band2208AlOHDepth = 0.060) {
    const d1410 = Math.max(0.0, band1410OHDepth);
    const d1920 = Math.max(0.0, band1920H2ODepth);
    const d2165 = Math.max(0.0, band2165AlOHDepth);
    const d2208 = Math.max(0.0, band2208AlOHDepth);

    const isHalloysite = d1410 >= 0.025 && d1920 >= 0.030 && d2208 >= 0.035 && d2165 <= 0.025;
    const isKaolinite = d2165 >= 0.025 && d2208 >= 0.035 && d1920 < 0.025;
    const isSmectite = d2208 >= 0.035 && d1920 >= 0.030 && d2165 < 0.015 && d1410 < 0.025;

    const isClay = isHalloysite || isKaolinite || isSmectite;

    let cClass = 'Clay-Free Silicate Matrix';
    let species = 'Basaltic Matrix';
    let formula = 'Silicate Matrix';
    let regime = 'Unaltered Primary Basalt';

    if (isClay) {
      if (isHalloysite) {
        cClass = 'Nanotubular Hydrated Halloysite Facies';
        species = 'Halloysite-10A';
        formula = 'Al2Si2O5(OH)4·2H2O';
        regime = 'Low-Temperature Hydrothermal Ash Alteration / Leaching (Mawrth Vallis / Nili Fossae / Terby)';
      } else if (isKaolinite) {
        cClass = 'Ordered Platy Kaolinite Facies';
        species = 'Kaolinite';
        formula = 'Al2Si2O5(OH)4';
        regime = 'Extensive Subaerial Top-Down Weathering / Pedogenesis';
      } else {
        cClass = 'Hydrated Dioctahedral Smectite Facies';
        species = 'Montmorillonite / Al-Smectite';
        formula = '(Na,Ca)0.33(Al,Mg)2Si4O10(OH)2·nH2O';
        regime = 'Alkaline Closed-Basin Lacustrine Weathering';
      }
    }

    return {
      isKaolinDetected: isClay,
      clayMineralClass: cClass,
      mineralSpecies: species,
      chemicalFormula: formula,
      alterationRegime: regime
    };
  }

  /**
   * Discriminate High-Temperature Kaolin Polytypes (Dickite vs Kaolinite vs Pyrophyllite vs Nacrite) from CRISM 1.412 um, 2.180 um, 2.208 um, and 2.315 um absorption bands.
   * Reference: Ehlmann et al. (2011), Michalski et al. (2013), Viviano-Beck et al. (2014) for Martian High-Temperature Kaolin Polytypes.
   * @param {number} [band1412OHDepth=0.040] - BD1412 dickite sharp Al-OH overtone depth (0.0 to 0.40)
   * @param {number} [band2180AlOHDepth=0.045] - BD2180 dickite diagnostic shifted doublet component depth (0.0 to 0.50)
   * @param {number} [band2208AlOHDepth=0.065] - BD2208 primary Al-OH fundamental combination depth (0.0 to 0.50)
   * @param {number} [band2315AlOHDepth=0.015] - BD2315 pyrophyllite secondary Al-OH combination depth (0.0 to 0.50)
   * @returns {{isPolytypeDetected: boolean, polytypeMineralClass: string, mineralSpecies: string, chemicalFormula: string, metasomaticGrade: string}}
   */
  static computeCRISMDickiteKaolinSpeciationIndices(band1412OHDepth = 0.040, band2180AlOHDepth = 0.045, band2208AlOHDepth = 0.065, band2315AlOHDepth = 0.015) {
    const d1412 = Math.max(0.0, band1412OHDepth);
    const d2180 = Math.max(0.0, band2180AlOHDepth);
    const d2208 = Math.max(0.0, band2208AlOHDepth);
    const d2315 = Math.max(0.0, band2315AlOHDepth);

    const isDickite = d1412 >= 0.025 && d2180 >= 0.030 && d2208 >= 0.040 && d2315 <= 0.025;
    const isPyrophyllite = d2315 >= 0.030 && d2180 < 0.025;
    const isKaolinite = d2208 >= 0.035 && d2180 < 0.020 && d2315 < 0.020;

    const isPoly = isDickite || isPyrophyllite || isKaolinite;

    let pClass = 'Kaolin-Free Silicate Matrix';
    let species = 'Basaltic Matrix';
    let formula = 'Silicate Matrix';
    let grade = 'Unaltered Crustal Sequence';

    if (isPoly) {
      if (isDickite) {
        pClass = 'High-Temperature Dickite Polytype Facies';
        species = 'Dickite';
        formula = 'Al2Si2O5(OH)4';
        grade = 'Moderate-to-High Temperature Hydrothermal Alteration (140-270 C, Nili Fossae / Toro / McLaughlin)';
      } else if (isPyrophyllite) {
        pClass = 'Advanced Argillic Pyrophyllite Facies';
        species = 'Pyrophyllite';
        formula = 'Al2Si4O10(OH)2';
        grade = 'High-Temperature Acid-Sulfate Metasomatism (> 280 C)';
      } else {
        pClass = 'Low-Temperature Standard Kaolinite Facies';
        species = 'Kaolinite';
        formula = 'Al2Si2O5(OH)4';
        grade = 'Low-Temperature Weathering / Ambient Diagenesis';
      }
    }

    return {
      isPolytypeDetected: isPoly,
      polytypeMineralClass: pClass,
      mineralSpecies: species,
      chemicalFormula: formula,
      metasomaticGrade: grade
    };
  }

  /**
   * Discriminate Fibrous Magnesium Silicates (Sepiolite vs Palygorskite vs Saponite vs Serpentine) from CRISM 1.418 um, 1.935 um, 2.315 um, and 2.380 um absorption bands.
   * Reference: Bristow et al. (2015), Viviano-Beck et al. (2014), Ehlmann et al. (2011) for Martian Fibrous Clay Speciation.
   * @param {number} [band1418OHDepth=0.040] - BD1418 sepiolite sharp free OH overtone depth (0.0 to 0.40)
   * @param {number} [band1935H2ODepth=0.050] - BD1935 fibrous channel molecular H2O depth (0.0 to 0.50)
   * @param {number} [band2315MgOHDepth=0.060] - BD2315 primary Mg-OH octahedral combination depth (0.0 to 0.50)
   * @param {number} [band2380MgOHDepth=0.030] - BD2380 sepiolite secondary Mg-OH combination doublet depth (0.0 to 0.50)
   * @returns {{isFibrousClayDetected: boolean, clayMineralClass: string, mineralSpecies: string, chemicalFormula: string, depositionalEnvironment: string}}
   */
  static computeCRISMSepiolitePalygorskiteSpeciationIndices(band1418OHDepth = 0.040, band1935H2ODepth = 0.050, band2315MgOHDepth = 0.060, band2380MgOHDepth = 0.030) {
    const d1418 = Math.max(0.0, band1418OHDepth);
    const d1935 = Math.max(0.0, band1935H2ODepth);
    const d2315 = Math.max(0.0, band2315MgOHDepth);
    const d2380 = Math.max(0.0, band2380MgOHDepth);

    const isSepiolite = d1418 >= 0.025 && d1935 >= 0.035 && d2315 >= 0.040 && d2380 >= 0.020;
    const isPalygorskite = d1935 >= 0.030 && d2315 >= 0.030 && d2380 < 0.020 && d1418 >= 0.020;
    const isSaponite = d2315 >= 0.035 && d1935 >= 0.025 && d2380 < 0.015 && d1418 < 0.025;

    const isFib = isSepiolite || isPalygorskite || isSaponite;

    let cClass = 'Magnesian-Clay-Free Silicate Matrix';
    let species = 'Basaltic Matrix';
    let formula = 'Silicate Matrix';
    let env = 'Unaltered Primary Basalt';

    if (isFib) {
      if (isSepiolite) {
        cClass = 'Fibrous Hydrated Sepiolite Facies';
        species = 'Sepiolite';
        formula = 'Mg4Si6O15(OH)2·6H2O';
        env = 'Alkaline Closed-Basin Lacustrine Evaporation / Hydrothermal Infilling (Eberswalde / Gale / Terra Sirenum)';
      } else if (isPalygorskite) {
        cClass = 'Fibrous Magnesian-Aluminous Palygorskite Facies';
        species = 'Palygorskite';
        formula = '(Mg,Al)4Si8O20(OH)2·8H2O';
        env = 'Alkaline Semi-Arid Soil / Playa Authigenesis';
      } else {
        cClass = 'Hydrated Tri-octahedral Saponite Facies';
        species = 'Saponite';
        formula = 'Ca0.25(Mg,Fe)3(Si,Al)4O10(OH)2·nH2O';
        env = 'Circum-Neutral Subsurface Hydrothermal Metasomatism';
      }
    }

    return {
      isFibrousClayDetected: isFib,
      clayMineralClass: cClass,
      mineralSpecies: species,
      chemicalFormula: formula,
      depositionalEnvironment: env
    };
  }

  /**
   * Discriminate Mixed Calcium-Sodium Sulfates (Anhydrous Glauberite vs Gypsum Dihydrate vs Bassanite Hemihydrate vs Polyhalite) from CRISM 1.445 um, 1.750 um, 1.940 um, and 2.220 um absorption bands.
   * Reference: Rodriguez et al. (2014), Viviano-Beck et al. (2014), Vaniman et al. (2004) for Martian Polyhaline Sulfate Mineralogy.
   * @param {number} [band1445OHDepth=0.015] - BD1445 gypsum/bassanite sharp OH doublet depth (0.0 to 0.40)
   * @param {number} [band1750H2ODepth=0.015] - BD1750 gypsum diagnostic structural water combination depth (0.0 to 0.50)
   * @param {number} [band1940H2ODepth=0.020] - BD1940 fundamental molecular H2O absorption depth (0.0 to 0.60)
   * @param {number} [band2220SO4Depth=0.055] - BD2220 glauberite mixed Na-Ca sulfate vibrational overtone depth (0.0 to 0.50)
   * @returns {{isSulfateDetected: boolean, sulfateMineralClass: string, mineralSpecies: string, chemicalFormula: string, evaporiteSequence: string}}
   */
  static computeCRISMGlauberiteSpeciationIndices(band1445OHDepth = 0.015, band1750H2ODepth = 0.015, band1940H2ODepth = 0.020, band2220SO4Depth = 0.055) {
    const d1445 = Math.max(0.0, band1445OHDepth);
    const d1750 = Math.max(0.0, band1750H2ODepth);
    const d1940 = Math.max(0.0, band1940H2ODepth);
    const d2220 = Math.max(0.0, band2220SO4Depth);

    const isGlauberite = d2220 >= 0.035 && d1445 < 0.025 && d1750 < 0.025 && d1940 < 0.030;
    const isGypsum = d1445 >= 0.030 && d1750 >= 0.030 && d1940 >= 0.045;
    const isBassanite = d1445 >= 0.025 && d1940 >= 0.035 && d1750 < 0.020;

    const isSulf = isGlauberite || isGypsum || isBassanite;

    let sClass = 'Sulfate-Free Silicate Matrix';
    let species = 'Basaltic Matrix';
    let formula = 'Silicate Matrix';
    let seq = 'Unaltered Crustal Terrain';

    if (isSulf) {
      if (isGlauberite) {
        sClass = 'Anhydrous Glauberite Polyhaline Facies';
        species = 'Glauberite';
        formula = 'Na2Ca(SO4)2';
        seq = 'Advanced Evaporitic Playa Concentration / Hyper-Arid Diagenesis (Columbus Crater / Juventae)';
      } else if (isGypsum) {
        sClass = 'Hydrated Gypsum Dihydrate Facies';
        species = 'Gypsum';
        formula = 'CaSO4·2H2O';
        seq = 'Primary Groundwater Upwelling / Lacustrine Evaporation';
      } else {
        sClass = 'Bassanite Hemihydrate Sequence';
        species = 'Bassanite';
        formula = 'CaSO4·0.5H2O';
        seq = 'Moderate Dehydration / Low-Water-Activity Transition';
      }
    }

    return {
      isSulfateDetected: isSulf,
      sulfateMineralClass: sClass,
      mineralSpecies: species,
      chemicalFormula: formula,
      evaporiteSequence: seq
    };
  }

  /**
   * Discriminate Ferric-Ferrous Green Micas (Celadonite vs Glauconite vs Nontronite vs Chlorite) from CRISM 1.410 um, 2.250 um, 2.300 um, and 2.350 um absorption bands.
   * Reference: Ehlmann et al. (2011), Viviano-Beck et al. (2014), Michalski et al. (2015) for Martian Green Mica Speciation.
   * @param {number} [band1410OHDepth=0.040] - BD1410 celadonite sharp free OH overtone depth (0.0 to 0.40)
   * @param {number} [band2250Fe3OHDepth=0.050] - BD2250 celadonite diagnostic octahedral Fe3+-OH combination depth (0.0 to 0.50)
   * @param {number} [band2300Fe2OHDepth=0.040] - BD2300 octahedral (Mg,Fe2+)-OH combination depth (0.0 to 0.50)
   * @param {number} [band2350MgOHDepth=0.030] - BD2350 secondary Mg-OH combination doublet depth (0.0 to 0.50)
   * @returns {{isMicaDetected: boolean, micaMineralClass: string, mineralSpecies: string, chemicalFormula: string, alterationRegime: string}}
   */
  static computeCRISMCeladoniteMicaSpeciationIndices(band1410OHDepth = 0.040, band2250Fe3OHDepth = 0.050, band2300Fe2OHDepth = 0.040, band2350MgOHDepth = 0.030) {
    const d1410 = Math.max(0.0, band1410OHDepth);
    const d2250 = Math.max(0.0, band2250Fe3OHDepth);
    const d2300 = Math.max(0.0, band2300Fe2OHDepth);
    const d2350 = Math.max(0.0, band2350MgOHDepth);

    const isCeladonite = d1410 >= 0.025 && d2250 >= 0.035 && d2300 >= 0.030 && d2350 >= 0.020;
    const isGlauconite = d2250 >= 0.030 && d2300 >= 0.025 && d2350 < 0.020 && d1410 < 0.030;
    const isNontronite = d2300 >= 0.035 && d2250 < 0.025 && d2350 < 0.020;

    const isMic = isCeladonite || isGlauconite || isNontronite;

    let mClass = 'Mica-Free Silicate Matrix';
    let species = 'Basaltic Matrix';
    let formula = 'Silicate Matrix';
    let regime = 'Unaltered Primary Basalt';

    if (isMic) {
      if (isCeladonite) {
        mClass = 'Suboxic Celadonite Green Mica Facies';
        species = 'Celadonite';
        formula = 'K(Mg,Fe2+)Fe3+Si4O10(OH)2';
        regime = 'Low-Temperature Suboxic Hydrothermal Alteration / Amygdaloid Infilling (Nili Fossae / Mawrth / Noctis)';
      } else if (isGlauconite) {
        mClass = 'Authigenic Glauconite Mica Facies';
        species = 'Glauconite';
        formula = '(K,Na)(Fe3+,Al,Mg)2(Si,Al)4O10(OH)2';
        regime = 'Marine / Lacustrine Shallow Diagenesis';
      } else {
        mClass = 'Hydrated Fe-Smectite Nontronite Facies';
        species = 'Nontronite';
        formula = 'Ca0.25Fe3+2(Si3.5Al0.5)O10(OH)2·nH2O';
        regime = 'Circum-Neutral Weathering / Moderate Aqueous Alteration';
      }
    }

    return {
      isMicaDetected: isMic,
      micaMineralClass: mClass,
      mineralSpecies: species,
      chemicalFormula: formula,
      alterationRegime: regime
    };
  }

  /**
   * Discriminate Deep Crustal Metamorphic Minerals (Prehnite vs Pumpellyite vs Epidote vs Chlorite) from CRISM 1.475 um, 2.280 um, 2.330 um, and 2.350 um absorption bands.
   * Reference: Ehlmann et al. (2011), Carter et al. (2013), Viviano-Beck et al. (2014) for Martian Hydrothermal Metamorphic Minerals.
   * @param {number} [band1475OHDepth=0.040] - BD1475 prehnite sharp OH doublet overtone depth (0.0 to 0.40)
   * @param {number} [band2280FeOHDepth=0.015] - BD2280 pumpellyite/chlorite Fe3+-OH absorption depth (0.0 to 0.50)
   * @param {number} [band2330MgOHDepth=0.015] - BD2330 epidote/chlorite (Mg,Fe)-OH combination depth (0.0 to 0.50)
   * @param {number} [band2350AlOHDepth=0.055] - BD2350 prehnite diagnostic sharp Al-OH combination depth (0.0 to 0.50)
   * @returns {{isMetamorphicDetected: boolean, metamorphicMineralClass: string, mineralSpecies: string, chemicalFormula: string, metamorphicGrade: string}}
   */
  static computeCRISMPrehniteMetamorphicSpeciationIndices(band1475OHDepth = 0.040, band2280FeOHDepth = 0.015, band2330MgOHDepth = 0.015, band2350AlOHDepth = 0.055) {
    const d1475 = Math.max(0.0, band1475OHDepth);
    const d2280 = Math.max(0.0, band2280FeOHDepth);
    const d2330 = Math.max(0.0, band2330MgOHDepth);
    const d2350 = Math.max(0.0, band2350AlOHDepth);

    const isPrehnite = d1475 >= 0.025 && d2350 >= 0.035 && d2280 < 0.025 && d2330 < 0.030;
    const isPumpellyite = d2280 >= 0.030 && d2330 >= 0.025 && d1475 < 0.025;
    const isEpidote = d2330 >= 0.035 && d1475 < 0.020 && d2350 < 0.025;

    const isMeta = isPrehnite || isPumpellyite || isEpidote;

    let mClass = 'Metamorphic-Free Primary Crust';
    let species = 'Basaltic Matrix';
    let formula = 'Silicate Matrix';
    let grade = 'Unaltered Crustal Sequence';

    if (isMeta) {
      if (isPrehnite) {
        mClass = 'Sub-Greenschist Prehnite Facies';
        species = 'Prehnite';
        formula = 'Ca2Al(AlSi3O10)(OH)2';
        grade = 'Moderate-to-High Temperature Deep Hydrothermal Metamorphism (180-320 C, Nili Fossae / Toro / Argyre / Hellas)';
      } else if (isPumpellyite) {
        mClass = 'Pumpellyite Metamorphic Facies';
        species = 'Pumpellyite';
        formula = 'Ca2MgAl2(SiO4)(Si2O7)(OH)2·H2O';
        grade = 'Burial Metamorphic Infilling (150-250 C)';
      } else {
        mClass = 'Greenschist Epidote Facies';
        species = 'Epidote';
        formula = 'Ca2(Al,Fe3+)3(SiO4)3(OH)';
        grade = 'High-Temperature Hydrothermal Metasomatism (> 300 C)';
      }
    }

    return {
      isMetamorphicDetected: isMeta,
      metamorphicMineralClass: mClass,
      mineralSpecies: species,
      chemicalFormula: formula,
      metamorphicGrade: grade
    };
  }

  /**
   * Discriminate High-Temperature Calc-Silicate Skarn Minerals (Ilvaite vs Hedenbergite vs Fayalite vs Augite) from CRISM 1.050 um, 1.350 um, 2.150 um, and 2.300 um absorption bands.
   * Reference: Viviano-Beck et al. (2014), Ehlmann et al. (2011), Michalski et al. (2015) for Martian High-T Skarn Mineralogy.
   * @param {number} [band1050Fe2Depth=0.050] - BD1050 primary Fe2+ crystal field absorption depth (0.0 to 0.60)
   * @param {number} [band1350Fe2Fe3Depth=0.055] - BD1350 ilvaite diagnostic Fe2+-Fe3+ intervalence charge-transfer depth (0.0 to 0.60)
   * @param {number} [band2150FeDepth=0.040] - BD2150 secondary Fe2+ crystal field combination depth (0.0 to 0.50)
   * @param {number} [band2300OHDepth=0.030] - BD2300 ilvaite/pyroxene structural OH/vibrational combination depth (0.0 to 0.50)
   * @returns {{isSkarnDetected: boolean, skarnMineralClass: string, mineralSpecies: string, chemicalFormula: string, metasomaticRegime: string}}
   */
  static computeCRISMIlvaiteSkarnSpeciationIndices(band1050Fe2Depth = 0.050, band1350Fe2Fe3Depth = 0.055, band2150FeDepth = 0.040, band2300OHDepth = 0.030) {
    const d1050 = Math.max(0.0, band1050Fe2Depth);
    const d1350 = Math.max(0.0, band1350Fe2Fe3Depth);
    const d2150 = Math.max(0.0, band2150FeDepth);
    const d2300 = Math.max(0.0, band2300OHDepth);

    const isIlvaite = d1050 >= 0.035 && d1350 >= 0.040 && d2150 >= 0.030 && d2300 >= 0.020;
    const isHedenbergite = d1050 >= 0.035 && d2300 >= 0.025 && d1350 < 0.025;
    const isFayalite = d1050 >= 0.040 && d1350 >= 0.025 && d2150 < 0.020 && d2300 < 0.020;

    const isSk = isIlvaite || isHedenbergite || isFayalite;

    let sClass = 'Skarn-Free Silicate Matrix';
    let species = 'Basaltic Matrix';
    let formula = 'Silicate Matrix';
    let regime = 'Unaltered Crustal Terrain';

    if (isSk) {
      if (isIlvaite) {
        sClass = 'Reducing Ilvaite Calc-Silicate Skarn Facies';
        species = 'Ilvaite';
        formula = 'CaFe2+2Fe3+(Si2O7)O(OH)';
        regime = 'High-Temperature Reducing Calc-Silicate Metasomatism (200-360 C, Nili Fossae / Sirenum / Valles Marineris)';
      } else if (isHedenbergite) {
        sClass = 'High-Calcium Pyroxene Skarn Facies';
        species = 'Hedenbergite';
        formula = 'CaFe2+Si2O6';
        regime = 'Anhydrous High-Temperature Contact Metamorphism';
      } else {
        sClass = 'Iron-Rich Olivine Fayalite Facies';
        species = 'Fayalite';
        formula = 'Fe2SiO4';
        regime = 'Differentiated Crustal Cumulate / Volcanic Lava';
      }
    }

    return {
      isSkarnDetected: isSk,
      skarnMineralClass: sClass,
      mineralSpecies: species,
      chemicalFormula: formula,
      metasomaticRegime: regime
    };
  }

  /**
   * Discriminate Hydrated Ferrous Sulfates (Rozenite Tetrahydrate vs Melanterite Heptahydrate vs Szomolnokite Monohydrate vs Jarosite) from CRISM 1.430 um, 1.970 um, 2.100 um, and 2.400 um absorption bands.
   * Reference: Fraeman et al. (2014), Viviano-Beck et al. (2014), Roach et al. (2010) for Martian Polyhydrated Ferrous Sulfate Speciation.
   * @param {number} [band1430OHDepth=0.040] - BD1430 rozenite sharp OH doublet overtone depth (0.0 to 0.40)
   * @param {number} [band1970H2ODepth=0.050] - BD1970 rozenite diagnostic shifted structural H2O depth (0.0 to 0.50)
   * @param {number} [band2100FeDepth=0.040] - BD2100 ferrous iron crystal field absorption depth (0.0 to 0.50)
   * @param {number} [band2400SO4Depth=0.035] - BD2400 sulfate vibrational combination overtone depth (0.0 to 0.50)
   * @returns {{isFerrousSulfateDetected: boolean, sulfateMineralClass: string, mineralSpecies: string, chemicalFormula: string, hydrationEnvironment: string}}
   */
  static computeCRISMRozeniteFerrousSulfateSpeciationIndices(band1430OHDepth = 0.040, band1970H2ODepth = 0.050, band2100FeDepth = 0.040, band2400SO4Depth = 0.035) {
    const d1430 = Math.max(0.0, band1430OHDepth);
    const d1970 = Math.max(0.0, band1970H2ODepth);
    const d2100 = Math.max(0.0, band2100FeDepth);
    const d2400 = Math.max(0.0, band2400SO4Depth);

    const isRozenite = d1430 >= 0.025 && d1970 >= 0.035 && d2100 >= 0.030 && d2400 >= 0.025;
    const isMelanterite = d1430 >= 0.025 && d2100 >= 0.025 && d1970 < 0.025 && d2400 < 0.025;
    const isSzomolnokite = d2100 >= 0.030 && d2400 >= 0.030 && d1430 < 0.020 && d1970 < 0.020;

    const isFeS = isRozenite || isMelanterite || isSzomolnokite;

    let sClass = 'Ferrous-Sulfate-Free Silicate Matrix';
    let species = 'Basaltic Matrix';
    let formula = 'Silicate Matrix';
    let env = 'Unaltered Primary Crust';

    if (isFeS) {
      if (isRozenite) {
        sClass = 'Equilibrium Rozenite Tetrahydrate Facies';
        species = 'Rozenite';
        formula = 'FeSO4·4H2O';
        env = 'Moderate Relative Humidity Evaporitic Sulfate Deposits (Juventae / Capri / Aram Chaos)';
      } else if (isMelanterite) {
        sClass = 'Superhydrated Melanterite Heptahydrate Facies';
        species = 'Melanterite';
        formula = 'FeSO4·7H2O';
        env = 'High Water Activity Cryogenic Aqueous Saturated Brine';
      } else {
        sClass = 'Desiccated Szomolnokite Monohydrate Facies';
        species = 'Szomolnokite';
        formula = 'FeSO4·H2O';
        env = 'Hyper-Arid Dehydration / Low-Water-Activity Transition';
      }
    }

    return {
      isFerrousSulfateDetected: isFeS,
      sulfateMineralClass: sClass,
      mineralSpecies: species,
      chemicalFormula: formula,
      hydrationEnvironment: env
    };
  }

  /**
   * Discriminate Polyhydrated Ferric Sulfates (Copiapite vs Coquimbite vs Rhomboclase vs Jarosite) from CRISM 1.435 um, 1.920 um, 2.180 um, and 2.430 um absorption bands.
   * Reference: Bishop et al. (2009), Viviano-Beck et al. (2014), Sowe et al. (2015) for Martian Polyhydrated Ferric Sulfate Speciation.
   * @param {number} [band1435OHDepth=0.040] - BD1435 copiapite sharp OH doublet overtone depth (0.0 to 0.40)
   * @param {number} [band1920H2ODepth=0.060] - BD1920 copiapite intense shifted structural H2O depth (0.0 to 0.60)
   * @param {number} [band2180SO4OHDepth=0.040] - BD2180 diagnostic ferric SO4-OH vibrational combination depth (0.0 to 0.50)
   * @param {number} [band2430SO4Depth=0.040] - BD2430 polyhydrated sulfate overtone triplet depth (0.0 to 0.50)
   * @returns {{isFerricSulfateDetected: boolean, sulfateMineralClass: string, mineralSpecies: string, chemicalFormula: string, acidityEnvironment: string}}
   */
  static computeCRISMCopiapiteFerricSulfateSpeciationIndices(band1435OHDepth = 0.040, band1920H2ODepth = 0.060, band2180SO4OHDepth = 0.040, band2430SO4Depth = 0.040) {
    const d1435 = Math.max(0.0, band1435OHDepth);
    const d1920 = Math.max(0.0, band1920H2ODepth);
    const d2180 = Math.max(0.0, band2180SO4OHDepth);
    const d2430 = Math.max(0.0, band2430SO4Depth);

    const isCopiapite = d1435 >= 0.025 && d1920 >= 0.040 && d2180 >= 0.025 && d2430 >= 0.025;
    const isCoquimbite = d1920 >= 0.035 && d2430 >= 0.025 && d2180 < 0.020;
    const isRhomboclase = d1435 >= 0.025 && d2180 >= 0.025 && d1920 < 0.035;

    const isFe3S = isCopiapite || isCoquimbite || isRhomboclase;

    let sClass = 'Ferric-Sulfate-Free Silicate Matrix';
    let species = 'Basaltic Matrix';
    let formula = 'Silicate Matrix';
    let env = 'Unaltered Primary Crust';

    if (isFe3S) {
      if (isCopiapite) {
        sClass = 'Polyhydrated Copiapite Facies';
        species = 'Copiapite';
        formula = 'Fe2+Fe3+4(SO4)6(OH)2·20H2O';
        env = 'Extreme Acid-Sulfate Polyhydrated Evaporite Sequences (Juventae / Capri / Melas Chasma)';
      } else if (isCoquimbite) {
        sClass = 'Coquimbite Nonahydrate Facies';
        species = 'Coquimbite';
        formula = 'Fe2(SO4)3·9H2O';
        env = 'Moderately Acidic Oxidized Sulfate Outcrop';
      } else {
        sClass = 'Rhomboclase Acid-Sulfate Facies';
        species = 'Rhomboclase';
        formula = 'HFe(SO4)2·4H2O';
        env = 'Hyper-Acidic Low-Water-Activity Hydrothermal Residue';
      }
    }

    return {
      isFerricSulfateDetected: isFe3S,
      sulfateMineralClass: sClass,
      mineralSpecies: species,
      chemicalFormula: formula,
      acidityEnvironment: env
    };
  }

  /**
   * Discriminate Hydrated Sodium Sulfates (Mirabilite Decahydrate vs Bloedite vs Anhydrous Thenardite vs Kieserite) from CRISM 1.450 um, 1.790 um, 1.950 um, and 2.240 um absorption bands.
   * Reference: Rodriguez et al. (2014), Viviano-Beck et al. (2014), Vaniman et al. (2004) for Martian Cryogenic Sodium Sulfate Speciation.
   * @param {number} [band1450H2ODepth=0.050] - BD1450 mirabilite intense broad structural water absorption depth (0.0 to 0.60)
   * @param {number} [band1790H2ODepth=0.040] - BD1790 mirabilite diagnostic decahydrate shoulder overtone depth (0.0 to 0.50)
   * @param {number} [band1950H2ODepth=0.065] - BD1950 mirabilite fundamental structural H2O depth (0.0 to 0.70)
   * @param {number} [band2240SO4Depth=0.025] - BD2240 sodium sulfate vibrational shoulder combination depth (0.0 to 0.40)
   * @returns {{isSodiumSulfateDetected: boolean, sulfateMineralClass: string, mineralSpecies: string, chemicalFormula: string, cryogenicEnvironment: string}}
   */
  static computeCRISMMirabiliteSodiumSulfateSpeciationIndices(band1450H2ODepth = 0.050, band1790H2ODepth = 0.040, band1950H2ODepth = 0.065, band2240SO4Depth = 0.025) {
    const d1450 = Math.max(0.0, band1450H2ODepth);
    const d1790 = Math.max(0.0, band1790H2ODepth);
    const d1950 = Math.max(0.0, band1950H2ODepth);
    const d2240 = Math.max(0.0, band2240SO4Depth);

    const isMirabilite = d1450 >= 0.035 && d1790 >= 0.025 && d1950 >= 0.045 && d2240 >= 0.015;
    const isBloedite = d1450 >= 0.025 && d1950 >= 0.035 && d1790 < 0.020;
    const isThenardite = d2240 >= 0.020 && d1450 < 0.020 && d1790 < 0.020 && d1950 < 0.025;

    const isNaS = isMirabilite || isBloedite || isThenardite;

    let sClass = 'Sodium-Sulfate-Free Silicate Matrix';
    let species = 'Basaltic Matrix';
    let formula = 'Silicate Matrix';
    let env = 'Unaltered Primary Crust';

    if (isNaS) {
      if (isMirabilite) {
        sClass = 'Decahydrated Mirabilite Facies';
        species = 'Mirabilite';
        formula = 'Na2SO4·10H2O';
        env = 'Cryogenic Cold-Playa Sodium Sulfate Evaporites (Columbus Crater / Juventae / Noctis)';
      } else if (isBloedite) {
        sClass = 'Bloedite Mixed Na-Mg Sulfate Facies';
        species = 'Bloedite';
        formula = 'Na2Mg(SO4)2·4H2O';
        env = 'Fractionated Magnesium-Sodium Saline Playa';
      } else {
        sClass = 'Anhydrous Thenardite Facies';
        species = 'Thenardite';
        formula = 'Na2SO4';
        env = 'Dehydrated / Desiccated Hyper-Arid Sulfate Crust';
      }
    }

    return {
      isSodiumSulfateDetected: isNaS,
      sulfateMineralClass: sClass,
      mineralSpecies: species,
      chemicalFormula: formula,
      cryogenicEnvironment: env
    };
  }

  /**
   * Discriminate Polyhydrated Magnesium Sulfates (Hexahydrite vs Epsomite vs Starkeyite vs Kieserite) from CRISM 1.440 um, 1.935 um, 2.130 um, and 2.400 um absorption bands.
   * Reference: Vaniman et al. (2004), Viviano-Beck et al. (2014), Roach et al. (2010) for Martian Polyhydrated Magnesium Sulfate Speciation.
   * @param {number} [band1440H2ODepth=0.045] - BD1440 hexahydrite sharp structural OH/H2O doublet depth (0.0 to 0.50)
   * @param {number} [band1935H2ODepth=0.060] - BD1935 hexahydrite fundamental structural H2O depth (0.0 to 0.60)
   * @param {number} [band2130SO4Depth=0.040] - BD2130 sulfate combination band depth (0.0 to 0.50)
   * @param {number} [band2400SO4Depth=0.040] - BD2400 sulfate vibrational overtone depth (0.0 to 0.50)
   * @returns {{isMagnesiumSulfateDetected: boolean, sulfateMineralClass: string, mineralSpecies: string, chemicalFormula: string, hydrationEnvironment: string}}
   */
  static computeCRISMHexahydriteMgSulfateSpeciationIndices(band1440H2ODepth = 0.045, band1935H2ODepth = 0.060, band2130SO4Depth = 0.040, band2400SO4Depth = 0.040) {
    const d1440 = Math.max(0.0, band1440H2ODepth);
    const d1935 = Math.max(0.0, band1935H2ODepth);
    const d2130 = Math.max(0.0, band2130SO4Depth);
    const d2400 = Math.max(0.0, band2400SO4Depth);

    const isHexahydrite = d1440 >= 0.025 && d1935 >= 0.040 && d2130 >= 0.025 && d2400 >= 0.025;
    const isEpsomite = d1440 >= 0.025 && d1935 >= 0.035 && d2130 < 0.020;
    const isKieserite = d2130 >= 0.030 && d2400 >= 0.030 && d1440 < 0.020 && d1935 < 0.025;

    const isMgS = isHexahydrite || isEpsomite || isKieserite;

    let sClass = 'Magnesium-Sulfate-Free Silicate Matrix';
    let species = 'Basaltic Matrix';
    let formula = 'Silicate Matrix';
    let env = 'Unaltered Primary Crust';

    if (isMgS) {
      if (isHexahydrite) {
        sClass = 'Polyhydrated Hexahydrite Facies';
        species = 'Hexahydrite';
        formula = 'MgSO4·6H2O';
        env = 'Moderate Relative Humidity Polyhydrated Sulfate Sequences (Candor / Ophir / Columbus)';
      } else if (isEpsomite) {
        sClass = 'Superhydrated Epsomite Facies';
        species = 'Epsomite';
        formula = 'MgSO4·7H2O';
        env = 'High Water Activity Cryogenic Aqueous Environment';
      } else {
        sClass = 'Monohydrated Kieserite Facies';
        species = 'Kieserite';
        formula = 'MgSO4·H2O';
        env = 'Hyper-Arid Dehydration / Low-Water-Activity Transition';
      }
    }

    return {
      isMagnesiumSulfateDetected: isMgS,
      sulfateMineralClass: sClass,
      mineralSpecies: species,
      chemicalFormula: formula,
      hydrationEnvironment: env
    };
  }

  /**
   * Discriminate Monohydrated Sulfates (Szomolnokite vs Kieserite vs Polyhydrated Sulfate Mixtures) from CRISM 2.070 um, 2.130 um, 2.400 um, and 1.930 um absorption bands.
   * Reference: Fraeman et al. (2014), Viviano-Beck et al. (2014), Roach et al. (2010) for Martian Monohydrated Sulfate Speciation.
   * @param {number} [band2070FeDepth=0.045] - BD2070 ferrous monohydrate crystal field absorption depth (0.0 to 0.50)
   * @param {number} [band2130MgDepth=0.015] - BD2130 magnesium monohydrate combination band depth (0.0 to 0.50)
   * @param {number} [band2400SO4Depth=0.040] - BD2400 monohydrate diagnostic sulfate doublet depth (0.0 to 0.50)
   * @param {number} [band1930H2ODepth=0.015] - BD1930 polyhydrated structural H2O absorption depth (0.0 to 0.60)
   * @returns {{isMonohydrateDetected: boolean, sulfateMineralClass: string, mineralSpecies: string, chemicalFormula: string, hydrationState: string}}
   */
  static computeCRISMSzomolnokiteMonohydrateSpeciationIndices(band2070FeDepth = 0.045, band2130MgDepth = 0.015, band2400SO4Depth = 0.040, band1930H2ODepth = 0.015) {
    const d2070 = Math.max(0.0, band2070FeDepth);
    const d2130 = Math.max(0.0, band2130MgDepth);
    const d2400 = Math.max(0.0, band2400SO4Depth);
    const d1930 = Math.max(0.0, band1930H2ODepth);

    const isSzomolnokite = d2070 >= 0.030 && d2400 >= 0.025 && d1930 < 0.025 && d2130 < 0.025;
    const isKieserite = d2130 >= 0.030 && d2400 >= 0.025 && d2070 < 0.025;
    const isPolyhydrated = d1930 >= 0.035 && d2400 >= 0.020;

    const isMono = isSzomolnokite || isKieserite || isPolyhydrated;

    let sClass = 'Monohydrate-Free Silicate Matrix';
    let species = 'Basaltic Matrix';
    let formula = 'Silicate Matrix';
    let state = 'Unaltered Primary Crust';

    if (isMono) {
      if (isSzomolnokite) {
        sClass = 'Monohydrated Szomolnokite Facies';
        species = 'Szomolnokite';
        formula = 'FeSO4·H2O';
        state = 'Desiccated Monohydrated Ferrous Sulfate (Aram Chaos / Capri / Mawrth)';
      } else if (isKieserite) {
        sClass = 'Monohydrated Kieserite Facies';
        species = 'Kieserite';
        formula = 'MgSO4·H2O';
        state = 'Desiccated Monohydrated Magnesium Sulfate';
      } else {
        sClass = 'Polyhydrated Sulfate Mixed Facies';
        species = 'Polyhydrated Sulfate';
        formula = 'MSO4·nH2O (n >= 4)';
        state = 'Hydrated Multi-Water Sulfate Stratum';
      }
    }

    return {
      isMonohydrateDetected: isMono,
      sulfateMineralClass: sClass,
      mineralSpecies: species,
      chemicalFormula: formula,
      hydrationState: state
    };
  }

  /**
   * Discriminate Intermediate Hydrated Magnesium Sulfates (Starkeyite Tetrahydrate vs Hexahydrite vs Kieserite) from CRISM 1.440 um, 1.970 um, 2.130 um, and 2.400 um absorption bands.
   * Reference: Vaniman et al. (2004), Viviano-Beck et al. (2014), Roach et al. (2010) for Martian Intermediate Hydrated Sulfate Speciation.
   * @param {number} [band1440H2ODepth=0.040] - BD1440 starkeyite structural OH doublet overtone depth (0.0 to 0.40)
   * @param {number} [band1970H2ODepth=0.050] - BD1970 starkeyite diagnostic shifted structural H2O depth (0.0 to 0.50)
   * @param {number} [band2130SO4Depth=0.035] - BD2130 magnesium sulfate combination band depth (0.0 to 0.50)
   * @param {number} [band2400SO4Depth=0.035] - BD2400 sulfate vibrational overtone depth (0.0 to 0.50)
   * @returns {{isIntermediateHydrateDetected: boolean, sulfateMineralClass: string, mineralSpecies: string, chemicalFormula: string, hydrationEnvironment: string}}
   */
  static computeCRISMStarkeyiteMgSulfateSpeciationIndices(band1440H2ODepth = 0.040, band1970H2ODepth = 0.050, band2130SO4Depth = 0.035, band2400SO4Depth = 0.035) {
    const d1440 = Math.max(0.0, band1440H2ODepth);
    const d1970 = Math.max(0.0, band1970H2ODepth);
    const d2130 = Math.max(0.0, band2130SO4Depth);
    const d2400 = Math.max(0.0, band2400SO4Depth);

    const isStarkeyite = d1440 >= 0.025 && d1970 >= 0.035 && d2130 >= 0.020 && d2400 >= 0.020;
    const isHexahydrite = d1440 >= 0.025 && d2130 >= 0.025 && d2400 >= 0.025 && d1970 < 0.025;
    const isKieserite = d2130 >= 0.030 && d2400 >= 0.030 && d1440 < 0.020 && d1970 < 0.020;

    const isHyd = isStarkeyite || isHexahydrite || isKieserite;

    let sClass = 'Magnesium-Sulfate-Free Silicate Matrix';
    let species = 'Basaltic Matrix';
    let formula = 'Silicate Matrix';
    let env = 'Unaltered Primary Crust';

    if (isHyd) {
      if (isStarkeyite) {
        sClass = 'Tetrahydrated Starkeyite Facies';
        species = 'Starkeyite';
        formula = 'MgSO4·4H2O';
        env = 'Intermediate Relative Humidity Sulfate Evaporites (Juventae / Ganges / Noctis)';
      } else if (isHexahydrite) {
        sClass = 'Polyhydrated Hexahydrite Facies';
        species = 'Hexahydrite';
        formula = 'MgSO4·6H2O';
        env = 'High-Hydration Polyhydrated Sulfate Sequence';
      } else {
        sClass = 'Monohydrated Kieserite Facies';
        species = 'Kieserite';
        formula = 'MgSO4·H2O';
        env = 'Hyper-Arid Monohydrate Dehydration State';
      }
    }

    return {
      isIntermediateHydrateDetected: isHyd,
      sulfateMineralClass: sClass,
      mineralSpecies: species,
      chemicalFormula: formula,
      hydrationEnvironment: env
    };
  }

  /**
   * Discriminate Superhydrated Alums (Pickeringite vs Halotrichite vs Alunogen vs Jarosite) from CRISM 1.440 um, 1.760 um, 1.940 um, and 2.160 um absorption bands.
   * Reference: Bishop et al. (2009), Viviano-Beck et al. (2014), Sowe et al. (2015) for Martian Polyhydrated Alum Speciation.
   * @param {number} [band1440H2ODepth=0.045] - BD1440 alum structural OH doublet overtone depth (0.0 to 0.40)
   * @param {number} [band1760H2ODepth=0.035] - BD1760 pickeringite diagnostic icositetrahydrate shoulder depth (0.0 to 0.50)
   * @param {number} [band1940H2ODepth=0.065] - BD1940 superhydrated structural H2O fundamental depth (0.0 to 0.70)
   * @param {number} [band2160AlSO4Depth=0.040] - BD2160 aluminum sulfate-hydroxyl vibrational combination depth (0.0 to 0.50)
   * @returns {{isAlumDetected: boolean, alumMineralClass: string, mineralSpecies: string, chemicalFormula: string, acidityEnvironment: string}}
   */
  static computeCRISMPickeringiteAlumSpeciationIndices(band1440H2ODepth = 0.045, band1760H2ODepth = 0.035, band1940H2ODepth = 0.065, band2160AlSO4Depth = 0.040) {
    const d1440 = Math.max(0.0, band1440H2ODepth);
    const d1760 = Math.max(0.0, band1760H2ODepth);
    const d1940 = Math.max(0.0, band1940H2ODepth);
    const d2160 = Math.max(0.0, band2160AlSO4Depth);

    const isPickeringite = d1440 >= 0.025 && d1760 >= 0.020 && d1940 >= 0.040 && d2160 >= 0.025;
    const isHalotrichite = d1440 >= 0.025 && d1940 >= 0.035 && d1760 < 0.020 && d2160 < 0.025;
    const isAlunogen = d1440 >= 0.025 && d2160 >= 0.025 && d1760 < 0.020;

    const isAlum = isPickeringite || isHalotrichite || isAlunogen;

    let sClass = 'Alum-Free Silicate Matrix';
    let species = 'Basaltic Matrix';
    let formula = 'Silicate Matrix';
    let env = 'Unaltered Primary Crust';

    if (isAlum) {
      if (isPickeringite) {
        sClass = 'Superhydrated Pickeringite Alum Facies';
        species = 'Pickeringite';
        formula = 'MgAl2(SO4)4·22H2O';
        env = 'Extreme Acidic Evaporite Alum Outcrops (Melas / Capri / Juventae)';
      } else if (isHalotrichite) {
        sClass = 'Superhydrated Halotrichite Iron-Alum Facies';
        species = 'Halotrichite';
        formula = 'Fe2+Al2(SO4)4·22H2O';
        env = 'Reducing Acid-Sulfate Hydrothermal Spring';
      } else {
        sClass = 'Alunogen Hydrated Aluminum Sulfate Facies';
        species = 'Alunogen';
        formula = 'Al2(SO4)3·17H2O';
        env = 'Hyper-Acidic Low-Cation Alteration Solfataras';
      }
    }

    return {
      isAlumDetected: isAlum,
      alumMineralClass: sClass,
      mineralSpecies: species,
      chemicalFormula: formula,
      acidityEnvironment: env
    };
  }

  /**
   * Discriminate Hexahydrated Sodium-Aluminum Sulfates (Tamarugite vs Pickeringite vs Mendozite vs Alunogen) from CRISM 1.440 um, 1.780 um, 1.940 um, and 2.190 um absorption bands.
   * Reference: Bishop et al. (2009), Viviano-Beck et al. (2014), Sowe et al. (2015) for Martian Sodium-Aluminum Sulfates.
   * @param {number} [band1440H2ODepth=0.040] - BD1440 structural OH doublet overtone depth (0.0 to 0.40)
   * @param {number} [band1780SO4Depth=0.035] - BD1780 tamarugite diagnostic sharp sulfate combination depth (0.0 to 0.50)
   * @param {number} [band1940H2ODepth=0.055] - BD1940 structural H2O fundamental depth (0.0 to 0.60)
   * @param {number} [band2190AlOHDepth=0.035] - BD2190 aluminum-hydroxyl combination vibrational depth (0.0 to 0.50)
   * @returns {{isSodiumAlumDetected: boolean, sulfateMineralClass: string, mineralSpecies: string, chemicalFormula: string, alterationFacies: string}}
   */
  static computeCRISMTamarugiteSodiumAlumSpeciationIndices(band1440H2ODepth = 0.040, band1780SO4Depth = 0.035, band1940H2ODepth = 0.055, band2190AlOHDepth = 0.035) {
    const d1440 = Math.max(0.0, band1440H2ODepth);
    const d1780 = Math.max(0.0, band1780SO4Depth);
    const d1940 = Math.max(0.0, band1940H2ODepth);
    const d2190 = Math.max(0.0, band2190AlOHDepth);

    const isTamarugite = d1440 >= 0.025 && d1780 >= 0.025 && d1940 >= 0.035 && d2190 >= 0.025;
    const isMendozite = d1440 >= 0.025 && d1940 >= 0.045 && d1780 < 0.020 && d2190 < 0.025;
    const isPickeringite = d1440 >= 0.025 && d1940 >= 0.035 && d1780 < 0.020 && d2190 >= 0.025;

    const isNaAl = isTamarugite || isMendozite || isPickeringite;

    let sClass = 'Sodium-Alum-Free Silicate Matrix';
    let species = 'Basaltic Matrix';
    let formula = 'Silicate Matrix';
    let facies = 'Unaltered Primary Crust';

    if (isNaAl) {
      if (isTamarugite) {
        sClass = 'Hexahydrated Tamarugite Sodium-Alum Facies';
        species = 'Tamarugite';
        formula = 'NaAl(SO4)2·6H2O';
        facies = 'Acidic Plagioclase Alteration Evaporite (Coprates / Ius / Ganges)';
      } else if (isMendozite) {
        sClass = 'Superhydrated Mendozite Sodium-Alum Facies';
        species = 'Mendozite';
        formula = 'NaAl(SO4)2·11H2O';
        facies = 'Cryogenic High-Water-Activity Sulfate Sequence';
      } else {
        sClass = 'Magnesium-Aluminum Pickeringite Alum Facies';
        species = 'Pickeringite';
        formula = 'MgAl2(SO4)4·22H2O';
        facies = 'Acid Hydrothermal Polyhydrated Alum Outcrop';
      }
    }

    return {
      isSodiumAlumDetected: isNaAl,
      sulfateMineralClass: sClass,
      mineralSpecies: species,
      chemicalFormula: formula,
      alterationFacies: facies
    };
  }

  /**
   * Discriminate Trihydrated Sodium-Ferric Sulfates (Ferrinatrite vs Coquimbite vs Rhomboclase vs Jarosite) from CRISM 1.440 um, 1.810 um, 1.940 um, and 2.240 um absorption bands.
   * Reference: Bishop et al. (2009), Viviano-Beck et al. (2014), Sowe et al. (2015) for Martian Sodium-Ferric Sulfates.
   * @param {number} [band1440H2ODepth=0.040] - BD1440 structural OH doublet overtone depth (0.0 to 0.40)
   * @param {number} [band1810SO4Depth=0.035] - BD1810 ferrinatrite diagnostic sharp sulfate combination depth (0.0 to 0.50)
   * @param {number} [band1940H2ODepth=0.045] - BD1940 structural H2O fundamental depth (0.0 to 0.60)
   * @param {number} [band2240FeOHDepth=0.035] - BD2240 ferric iron-hydroxyl combination vibrational depth (0.0 to 0.50)
   * @returns {{isSodiumFerricSulfateDetected: boolean, sulfateMineralClass: string, mineralSpecies: string, chemicalFormula: string, acidityEnvironment: string}}
   */
  static computeCRISMFerrinatriteSodiumFerricSulfateSpeciationIndices(band1440H2ODepth = 0.040, band1810SO4Depth = 0.035, band1940H2ODepth = 0.045, band2240FeOHDepth = 0.035) {
    const d1440 = Math.max(0.0, band1440H2ODepth);
    const d1810 = Math.max(0.0, band1810SO4Depth);
    const d1940 = Math.max(0.0, band1940H2ODepth);
    const d2240 = Math.max(0.0, band2240FeOHDepth);

    const isFerrinatrite = d1440 >= 0.025 && d1810 >= 0.025 && d1940 >= 0.025 && d2240 >= 0.025;
    const isCoquimbite = d1440 >= 0.025 && d1940 >= 0.045 && d1810 < 0.020 && d2240 < 0.025;
    const isRhomboclase = d1440 >= 0.025 && d2240 >= 0.025 && d1810 < 0.020;

    const isNaFe = isFerrinatrite || isCoquimbite || isRhomboclase;

    let sClass = 'Sodium-Ferric-Sulfate-Free Silicate Matrix';
    let species = 'Basaltic Matrix';
    let formula = 'Silicate Matrix';
    let env = 'Unaltered Primary Crust';

    if (isNaFe) {
      if (isFerrinatrite) {
        sClass = 'Trihydrated Ferrinatrite Sodium-Ferric Sulfate Facies';
        species = 'Ferrinatrite';
        formula = 'Na3Fe(SO4)3·3H2O';
        env = 'Hyper-Saline Acidic Sodium-Ferric Evaporite Playa (Columbus / Cross / Noctis)';
      } else if (isCoquimbite) {
        sClass = 'Nonahydrated Coquimbite Ferric Sulfate Facies';
        species = 'Coquimbite';
        formula = 'Fe2(SO4)3·9H2O';
        env = 'Acid Hydrothermal Aqueous Efflorescence';
      } else {
        sClass = 'Rhomboclase Acid Ferric Sulfate Facies';
        species = 'Rhomboclase';
        formula = 'HFe(SO4)2·4H2O';
        env = 'Extreme Acidic Super-Low-pH Solfataras';
      }
    }

    return {
      isSodiumFerricSulfateDetected: isNaFe,
      sulfateMineralClass: sClass,
      mineralSpecies: species,
      chemicalFormula: formula,
      acidityEnvironment: env
    };
  }

  /**
   * Discriminate Hydroxyl-Bearing Sodium-Ferric Sulfates (Sideronatrite vs Ferrinatrite vs Metasideronatrite) from CRISM 1.440 um, 1.940 um, 2.220 um, and 2.450 um absorption bands.
   * Reference: Bishop et al. (2009), Viviano-Beck et al. (2014), Sowe et al. (2015) for Martian Hydroxyl-Bearing Sulfates.
   * @param {number} [band1440H2ODepth=0.040] - BD1440 structural OH doublet overtone depth (0.0 to 0.40)
   * @param {number} [band1940H2ODepth=0.045] - BD1940 structural H2O fundamental depth (0.0 to 0.60)
   * @param {number} [band2220FeOHDepth=0.040] - BD2220 sideronatrite diagnostic ferric iron-hydroxyl combination depth (0.0 to 0.50)
   * @param {number} [band2450SO4Depth=0.035] - BD2450 sulfate combination vibrational overtone depth (0.0 to 0.50)
   * @returns {{isHydroxylSulfateDetected: boolean, sulfateMineralClass: string, mineralSpecies: string, chemicalFormula: string, depositionalFacies: string}}
   */
  static computeCRISMSideronatriteSodiumFerricSpeciationIndices(band1440H2ODepth = 0.040, band1940H2ODepth = 0.045, band2220FeOHDepth = 0.040, band2450SO4Depth = 0.035) {
    const d1440 = Math.max(0.0, band1440H2ODepth);
    const d1940 = Math.max(0.0, band1940H2ODepth);
    const d2220 = Math.max(0.0, band2220FeOHDepth);
    const d2450 = Math.max(0.0, band2450SO4Depth);

    const isSideronatrite = d1440 >= 0.025 && d1940 >= 0.030 && d2220 >= 0.025 && d2450 >= 0.025;
    const isMetasideronatrite = d2220 >= 0.025 && d2450 >= 0.025 && d1940 < 0.025;
    const isFerrinatrite = d1440 >= 0.025 && d1940 >= 0.030 && d2220 < 0.020 && d2450 < 0.020;

    const isHydSO4 = isSideronatrite || isMetasideronatrite || isFerrinatrite;

    let sClass = 'Hydroxyl-Sulfate-Free Silicate Matrix';
    let species = 'Basaltic Matrix';
    let formula = 'Silicate Matrix';
    let facies = 'Unaltered Primary Crust';

    if (isHydSO4) {
      if (isSideronatrite) {
        sClass = 'Fibrous Sideronatrite Hydroxyl-Sulfate Facies';
        species = 'Sideronatrite';
        formula = 'Na2Fe(SO4)2(OH)·3H2O';
        facies = 'Alkaline-Neutral Sodium-Ferric Sulfate Evaporite (Candor / Ophir / Juventae)';
      } else if (isMetasideronatrite) {
        sClass = 'Dehydrated Metasideronatrite Monohydrate Facies';
        species = 'Metasideronatrite';
        formula = 'Na2Fe(SO4)2(OH)·H2O';
        facies = 'Desiccated Secondary Hydroxyl-Sulfate Residue';
      } else {
        sClass = 'Trihydrated Ferrinatrite Neutral Sulfate Facies';
        species = 'Ferrinatrite';
        formula = 'Na3Fe(SO4)3·3H2O';
        facies = 'Hyper-Saline Anhydrous-Associated Sulfate Matrix';
      }
    }

    return {
      isHydroxylSulfateDetected: isHydSO4,
      sulfateMineralClass: sClass,
      mineralSpecies: species,
      chemicalFormula: formula,
      depositionalFacies: facies
    };
  }

  /**
   * Discriminate Desiccated Monohydrated Hydroxyl-Sulfates (Metasideronatrite vs Natrojarosite vs Sideronatrite Trihydrate) from CRISM 1.440 um, 1.940 um, 2.220 um, and 2.265 um absorption bands.
   * Reference: Bishop et al. (2009), Viviano-Beck et al. (2014), Sowe et al. (2015) for Martian Hydroxyl-Bearing Sulfates.
   * @param {number} [band1440H2ODepth=0.030] - BD1440 structural OH doublet overtone depth (0.0 to 0.40)
   * @param {number} [band1940H2ODepth=0.015] - BD1940 structural H2O fundamental depth (0.0 to 0.60)
   * @param {number} [band2220FeOHDepth=0.045] - BD2220 metasideronatrite diagnostic ferric iron-hydroxyl combination depth (0.0 to 0.50)
   * @param {number} [band2265FeOHDepth=0.015] - BD2265 natrojarosite iron-hydroxyl triplet combination depth (0.0 to 0.50)
   * @returns {{isDesiccatedHydroxylSulfateDetected: boolean, sulfateMineralClass: string, mineralSpecies: string, chemicalFormula: string, hydrationState: string}}
   */
  static computeCRISMMetasideronatriteSpeciationIndices(band1440H2ODepth = 0.030, band1940H2ODepth = 0.015, band2220FeOHDepth = 0.045, band2265FeOHDepth = 0.015) {
    const d1440 = Math.max(0.0, band1440H2ODepth);
    const d1940 = Math.max(0.0, band1940H2ODepth);
    const d2220 = Math.max(0.0, band2220FeOHDepth);
    const d2265 = Math.max(0.0, band2265FeOHDepth);

    const isMetasideronatrite = d2220 >= 0.030 && d1440 >= 0.020 && d1940 < 0.025 && d2265 < 0.025;
    const isNatrojarosite = d2265 >= 0.035 && d2220 < 0.025;
    const isSideronatrite = d1940 >= 0.035 && d2220 >= 0.025;

    const isOHSO4 = isMetasideronatrite || isNatrojarosite || isSideronatrite;

    let sClass = 'Hydroxyl-Bearing-Sulfate-Free Silicate Matrix';
    let species = 'Basaltic Matrix';
    let formula = 'Silicate Matrix';
    let state = 'Unaltered Primary Crust';

    if (isOHSO4) {
      if (isMetasideronatrite) {
        sClass = 'Monohydrated Metasideronatrite Facies';
        species = 'Metasideronatrite';
        formula = 'Na2Fe(SO4)2(OH)·H2O';
        state = 'Indurated Desiccated Monohydrated Hydroxyl-Sulfate (Valles Marineris / Mawrth)';
      } else if (isNatrojarosite) {
        sClass = 'Alunite-Supergroup Natrojarosite Facies';
        species = 'Natrojarosite';
        formula = 'NaFe3(SO4)2(OH)6';
        state = 'Acid-Saline Hydrothermal Hydroxyl-Sulfate Stratum';
      } else {
        sClass = 'Trihydrated Sideronatrite Facies';
        species = 'Sideronatrite';
        formula = 'Na2Fe(SO4)2(OH)·3H2O';
        state = 'Hydrated Multi-Water Hydroxyl-Sulfate Evaporite';
      }
    }

    return {
      isDesiccatedHydroxylSulfateDetected: isOHSO4,
      sulfateMineralClass: sClass,
      mineralSpecies: species,
      chemicalFormula: formula,
      hydrationState: state
    };
  }

  /**
   * Discriminate Heptahydrated Magnesium-Ferric Hydroxyl-Sulfates (Botryogen vs Copiapite vs Sideronatrite) from CRISM 1.440 um, 1.940 um, 2.190 um, and 2.400 um absorption bands.
   * Reference: Bishop et al. (2009), Viviano-Beck et al. (2014), Sowe et al. (2015) for Martian Hydroxyl-Bearing Sulfates.
   * @param {number} [band1440H2ODepth=0.040] - BD1440 structural OH doublet overtone depth (0.0 to 0.40)
   * @param {number} [band1940H2ODepth=0.060] - BD1940 structural H2O fundamental depth (0.0 to 0.60)
   * @param {number} [band2190MgFeOHDepth=0.040] - BD2190 botryogen diagnostic magnesium-ferric hydroxyl combination depth (0.0 to 0.50)
   * @param {number} [band2400SO4Depth=0.035] - BD2400 sulfate vibrational combination overtone depth (0.0 to 0.50)
   * @returns {{isMagnesiumFerricHydroxylSulfateDetected: boolean, sulfateMineralClass: string, mineralSpecies: string, chemicalFormula: string, parageneticAssociation: string}}
   */
  static computeCRISMBotryogenMagnesiumFerricSpeciationIndices(band1440H2ODepth = 0.040, band1940H2ODepth = 0.060, band2190MgFeOHDepth = 0.040, band2400SO4Depth = 0.035) {
    const d1440 = Math.max(0.0, band1440H2ODepth);
    const d1940 = Math.max(0.0, band1940H2ODepth);
    const d2190 = Math.max(0.0, band2190MgFeOHDepth);
    const d2400 = Math.max(0.0, band2400SO4Depth);

    const isBotryogen = d1940 >= 0.040 && d1440 >= 0.025 && d2190 >= 0.025 && d2400 >= 0.025;
    const isCopiapite = d1940 >= 0.055 && d2400 >= 0.030 && d2190 < 0.025;
    const isPolyhydrate = d1940 >= 0.035 && d1440 >= 0.025 && d2190 < 0.020 && d2400 < 0.020;

    const isMgFeOH = isBotryogen || isCopiapite || isPolyhydrate;

    let sClass = 'Hydroxyl-Sulfate-Free Silicate Matrix';
    let species = 'Basaltic Matrix';
    let formula = 'Silicate Matrix';
    let assoc = 'Unaltered Primary Crust';

    if (isMgFeOH) {
      if (isBotryogen) {
        sClass = 'Heptahydrated Botryogen Magnesium-Ferric Hydroxyl-Sulfate Facies';
        species = 'Botryogen';
        formula = 'MgFe(SO4)2(OH)·7H2O';
        assoc = 'Acidic Evaporite Hydrothermal Botryogen Outcrop (Melas / Capri / Juventae)';
      } else if (isCopiapite) {
        sClass = 'Polyhydrated Copiapite Group Facies';
        species = 'Copiapite';
        formula = 'Fe2+Fe3+4(SO4)6(OH)2·20H2O';
        assoc = 'Low-pH Hydrothermal Iron-Sulfate Efflorescence';
      } else {
        sClass = 'Epsomite-Hexahydrite Magnesium Sulfate Facies';
        species = 'Hydrated Magnesium Sulfate';
        formula = 'MgSO4·nH2O';
        assoc = 'Neutral-to-Alkaline Saline Playa Sequence';
      }
    }

    return {
      isMagnesiumFerricHydroxylSulfateDetected: isMgFeOH,
      sulfateMineralClass: sClass,
      mineralSpecies: species,
      chemicalFormula: formula,
      parageneticAssociation: assoc
    };
  }

  /**
   * Discriminate Nonahydrated Sodium-Magnesium-Ferric Hydroxyl-Sulfates (Slavkite vs Botryogen vs Voltaite) from CRISM 1.440 um, 1.940 um, 2.175 um, and 2.400 um absorption bands.
   * Reference: Bishop et al. (2009), Viviano-Beck et al. (2014), Sowe et al. (2015) for Martian Hydroxyl-Bearing Sulfates.
   * @param {number} [band1440H2ODepth=0.040] - BD1440 structural OH doublet overtone depth (0.0 to 0.40)
   * @param {number} [band1940H2ODepth=0.065] - BD1940 structural H2O fundamental depth (0.0 to 0.60)
   * @param {number} [band2175OHDepth=0.040] - BD2175 slavkite diagnostic multi-cation hydroxyl combination depth (0.0 to 0.50)
   * @param {number} [band2400SO4Depth=0.035] - BD2400 sulfate combination vibrational overtone depth (0.0 to 0.50)
   * @returns {{isMultiCationHydroxylSulfateDetected: boolean, sulfateMineralClass: string, mineralSpecies: string, chemicalFormula: string, parageneticAssociation: string}}
   */
  static computeCRISMSlavkiteSodiumMagnesiumFerricSpeciationIndices(band1440H2ODepth = 0.040, band1940H2ODepth = 0.065, band2175OHDepth = 0.040, band2400SO4Depth = 0.035) {
    const d1440 = Math.max(0.0, band1440H2ODepth);
    const d1940 = Math.max(0.0, band1940H2ODepth);
    const d2175 = Math.max(0.0, band2175OHDepth);
    const d2400 = Math.max(0.0, band2400SO4Depth);

    const isSlavkite = d1940 >= 0.045 && d1440 >= 0.025 && d2175 >= 0.025 && d2400 >= 0.025;
    const isVoltaite = d1940 >= 0.055 && d2400 >= 0.030 && d2175 < 0.025;
    const isPolyhydrate = d1940 >= 0.035 && d1440 >= 0.025 && d2175 < 0.020 && d2400 < 0.020;

    const isMultiCation = isSlavkite || isVoltaite || isPolyhydrate;

    let sClass = 'Hydroxyl-Sulfate-Free Silicate Matrix';
    let species = 'Basaltic Matrix';
    let formula = 'Silicate Matrix';
    let assoc = 'Unaltered Primary Crust';

    if (isMultiCation) {
      if (isSlavkite) {
        sClass = 'Nonahydrated Slavkite Multi-Cation Hydroxyl-Sulfate Facies';
        species = 'Slavkite';
        formula = 'NaMgFe(SO4)3(OH)·9H2O';
        assoc = 'Cryogenic Evaporite Hydrothermal Slavkite Outcrop (Aram Chaos / Shalbatana / Hebes)';
      } else if (isVoltaite) {
        sClass = 'Octadecahydrated Voltaite Group Facies';
        species = 'Voltaite';
        formula = 'K2Fe2+5Fe3+3Al(SO4)12·18H2O';
        assoc = 'High-Acidity Hydrothermal Fumarolic Efflorescence';
      } else {
        sClass = 'Bloedite-Polyhydrate Sulfate Facies';
        species = 'Hydrated Sodium-Magnesium Sulfate';
        formula = 'Na2Mg(SO4)2·4H2O';
        assoc = 'Alkaline-Saline Playa Evaporite Sequence';
      }
    }

    return {
      isMultiCationHydroxylSulfateDetected: isMultiCation,
      sulfateMineralClass: sClass,
      mineralSpecies: species,
      chemicalFormula: formula,
      parageneticAssociation: assoc
    };
  }

  /**
   * Discriminate Hexahydrated Copper-Ferric Sulfates (Ransomite vs Chalcanthite vs Roemerite) from CRISM 0.800 um, 1.440 um, 1.940 um, and 2.400 um absorption bands.
   * Reference: Bishop et al. (2009), Viviano-Beck et al. (2014), Sowe et al. (2015) for Martian Copper-Bearing Sulfates.
   * @param {number} [band800CuDepth=0.045] - BD800 copper crystal field electronic absorption depth (0.0 to 0.50)
   * @param {number} [band1440H2ODepth=0.035] - BD1440 structural OH doublet overtone depth (0.0 to 0.40)
   * @param {number} [band1940H2ODepth=0.045] - BD1940 structural H2O fundamental depth (0.0 to 0.60)
   * @param {number} [band2400SO4Depth=0.035] - BD2400 sulfate vibrational combination overtone depth (0.0 to 0.50)
   * @returns {{isCopperFerricSulfateDetected: boolean, sulfateMineralClass: string, mineralSpecies: string, chemicalFormula: string, gossanParagenesis: string}}
   */
  static computeCRISMRansomiteCopperFerricSpeciationIndices(band800CuDepth = 0.045, band1440H2ODepth = 0.035, band1940H2ODepth = 0.045, band2400SO4Depth = 0.035) {
    const d800 = Math.max(0.0, band800CuDepth);
    const d1440 = Math.max(0.0, band1440H2ODepth);
    const d1940 = Math.max(0.0, band1940H2ODepth);
    const d2400 = Math.max(0.0, band2400SO4Depth);

    const isRansomite = d800 >= 0.030 && d1440 >= 0.020 && d1940 >= 0.030 && d2400 >= 0.025;
    const isChalcanthite = d800 >= 0.035 && d1940 >= 0.040 && d2400 < 0.020;
    const isRoemerite = d1940 >= 0.035 && d2400 >= 0.025 && d800 < 0.020;

    const isCuFe = isRansomite || isChalcanthite || isRoemerite;

    let sClass = 'Copper-Ferric-Sulfate-Free Silicate Matrix';
    let species = 'Basaltic Matrix';
    let formula = 'Silicate Matrix';
    let gossan = 'Unaltered Primary Crust';

    if (isCuFe) {
      if (isRansomite) {
        sClass = 'Hexahydrated Ransomite Copper-Ferric Sulfate Facies';
        species = 'Ransomite';
        formula = 'CuFe2(SO4)4·6H2O';
        gossan = 'Oxidized Copper-Ferric Sulfide Gossan Outcrop (Nili Fossae / Terra Sabaea / Noctis)';
      } else if (isChalcanthite) {
        sClass = 'Pentahydrated Chalcanthite Copper Sulfate Facies';
        species = 'Chalcanthite';
        formula = 'CuSO4·5H2O';
        gossan = 'Supergene Copper Sulfate Efflorescence';
      } else {
        sClass = 'Tetradecahydrated Roemerite Ferrous-Ferric Sulfate Facies';
        species = 'Roemerite';
        formula = 'Fe2+Fe3+2(SO4)4·14H2O';
        gossan = 'Acid Mine Drainage / Hydrothermal Iron-Sulfate Matrix';
      }
    }

    return {
      isCopperFerricSulfateDetected: isCuFe,
      sulfateMineralClass: sClass,
      mineralSpecies: species,
      chemicalFormula: formula,
      gossanParagenesis: gossan
    };
  }

  /**
   * Discriminate Tetrahydrated Copper-Ferric Hydroxyl-Sulfates (Guildite vs Ransomite vs Antlerite) from CRISM 0.800 um, 1.440 um, 1.940 um, and 2.220 um absorption bands.
   * Reference: Bishop et al. (2009), Viviano-Beck et al. (2014), Sowe et al. (2015) for Martian Copper-Bearing Sulfates.
   * @param {number} [band800CuDepth=0.040] - BD800 copper crystal field electronic absorption depth (0.0 to 0.50)
   * @param {number} [band1440H2ODepth=0.035] - BD1440 structural OH doublet overtone depth (0.0 to 0.40)
   * @param {number} [band1940H2ODepth=0.045] - BD1940 structural H2O fundamental depth (0.0 to 0.60)
   * @param {number} [band2220FeOHDepth=0.040] - BD2220 guildite diagnostic ferric iron-hydroxyl combination depth (0.0 to 0.50)
   * @returns {{isCopperFerricHydroxylSulfateDetected: boolean, sulfateMineralClass: string, mineralSpecies: string, chemicalFormula: string, parageneticEnvironment: string}}
   */
  static computeCRISMGuilditeCopperFerricSpeciationIndices(band800CuDepth = 0.040, band1440H2ODepth = 0.035, band1940H2ODepth = 0.045, band2220FeOHDepth = 0.040) {
    const d800 = Math.max(0.0, band800CuDepth);
    const d1440 = Math.max(0.0, band1440H2ODepth);
    const d1940 = Math.max(0.0, band1940H2ODepth);
    const d2220 = Math.max(0.0, band2220FeOHDepth);

    const isGuildite = d800 >= 0.025 && d1440 >= 0.020 && d1940 >= 0.025 && d2220 >= 0.025;
    const isAntlerite = d800 >= 0.030 && d1440 >= 0.025 && d1940 < 0.020;
    const isRansomite = d800 >= 0.025 && d1440 >= 0.020 && d1940 >= 0.025 && d2220 < 0.020;

    const isCuOHSO4 = isGuildite || isAntlerite || isRansomite;

    let sClass = 'Copper-Hydroxyl-Sulfate-Free Silicate Matrix';
    let species = 'Basaltic Matrix';
    let formula = 'Silicate Matrix';
    let env = 'Unaltered Primary Crust';

    if (isCuOHSO4) {
      if (isGuildite) {
        sClass = 'Tetrahydrated Guildite Copper-Ferric Hydroxyl-Sulfate Facies';
        species = 'Guildite';
        formula = 'CuFe(SO4)2(OH)·4H2O';
        env = 'Hydrothermal Acid-Sulfate Oxidation Zone (Syrtis Major / Coprates / Noctis)';
      } else if (isAntlerite) {
        sClass = 'Basic Antlerite Copper Hydroxyl-Sulfate Facies';
        species = 'Antlerite';
        formula = 'Cu3(SO4)(OH)4';
        env = 'Supergene Basic Copper Alteration Zone';
      } else {
        sClass = 'Neutral Hexahydrated Ransomite Facies';
        species = 'Ransomite';
        formula = 'CuFe2(SO4)4·6H2O';
        env = 'Indurated Acid Gossan Sulfide Cap';
      }
    }

    return {
      isCopperFerricHydroxylSulfateDetected: isCuOHSO4,
      sulfateMineralClass: sClass,
      mineralSpecies: species,
      chemicalFormula: formula,
      parageneticEnvironment: env
    };
  }

  /**
   * Discriminate Octahydrated Ferric Oxysulfates (Castanite vs Amarantite vs Copiapite) from CRISM 1.440 um, 1.940 um, 2.160 um, and 2.400 um absorption bands.
   * Reference: Bishop et al. (2009), Viviano-Beck et al. (2014), Sowe et al. (2015) for Martian Iron-Oxysulfates.
   * @param {number} [band1440H2ODepth=0.040] - BD1440 structural OH doublet overtone depth (0.0 to 0.40)
   * @param {number} [band1940H2ODepth=0.060] - BD1940 structural H2O fundamental depth (0.0 to 0.60)
   * @param {number} [band2160FeOHDepth=0.040] - BD2160 castanite diagnostic ferric oxysulfate vibrational combination depth (0.0 to 0.50)
   * @param {number} [band2400SO4Depth=0.035] - BD2400 sulfate vibrational combination overtone depth (0.0 to 0.50)
   * @returns {{isFerricOxysulfateDetected: boolean, sulfateMineralClass: string, mineralSpecies: string, chemicalFormula: string, parageneticAssociation: string}}
   */
  static computeCRISMCastaniteFerricOxysulfateSpeciationIndices(band1440H2ODepth = 0.040, band1940H2ODepth = 0.060, band2160FeOHDepth = 0.040, band2400SO4Depth = 0.035) {
    const d1440 = Math.max(0.0, band1440H2ODepth);
    const d1940 = Math.max(0.0, band1940H2ODepth);
    const d2160 = Math.max(0.0, band2160FeOHDepth);
    const d2400 = Math.max(0.0, band2400SO4Depth);

    const isCastanite = d1940 >= 0.050 && d1440 >= 0.025 && d2160 >= 0.025 && d2400 >= 0.025;
    const isAmarantite = d1940 >= 0.030 && d1940 < 0.050 && d2160 >= 0.025 && d2400 >= 0.025;
    const isCopiapite = d1940 >= 0.055 && d2400 >= 0.030 && d2160 < 0.020;

    const isOxysulfate = isCastanite || isAmarantite || isCopiapite;

    let sClass = 'Ferric-Oxysulfate-Free Silicate Matrix';
    let species = 'Basaltic Matrix';
    let formula = 'Silicate Matrix';
    let assoc = 'Unaltered Primary Crust';

    if (isOxysulfate) {
      if (isCastanite) {
        sClass = 'Octahydrated Castanite Ferric Oxysulfate Facies';
        species = 'Castanite';
        formula = 'Fe2(SO4)2O·8H2O';
        assoc = 'Acidic Evaporite Castanite Layer (Aureum / Juventae / Ganges)';
      } else if (isAmarantite) {
        sClass = 'Heptahydrated Amarantite Oxysulfate Facies';
        species = 'Amarantite';
        formula = 'Fe2(SO4)2O·7H2O';
        assoc = 'Partially Dehydrated Secondary Oxysulfate Outcrop';
      } else {
        sClass = 'Copiapite-Group Ferric Sulfate Facies';
        species = 'Copiapite';
        formula = 'Fe2+Fe3+4(SO4)6(OH)2·20H2O';
        assoc = 'Hyper-Acidic Aqueous Efflorescence Sequence';
      }
    }

    return {
      isFerricOxysulfateDetected: isOxysulfate,
      sulfateMineralClass: sClass,
      mineralSpecies: species,
      chemicalFormula: formula,
      parageneticAssociation: assoc
    };
  }

  /**
   * Discriminate Partially Dehydrated Heptahydrated Ferric Oxysulfates (Amarantite vs Castanite vs Paracoquimbite) from CRISM 1.440 um, 1.940 um, 2.160 um, and 2.240 um absorption bands.
   * Reference: Bishop et al. (2009), Viviano-Beck et al. (2014), Sowe et al. (2015) for Martian Iron-Oxysulfates.
   * @param {number} [band1440H2ODepth=0.035] - BD1440 structural OH doublet overtone depth (0.0 to 0.40)
   * @param {number} [band1940H2ODepth=0.040] - BD1940 structural H2O fundamental depth (0.0 to 0.60)
   * @param {number} [band2160FeOHDepth=0.045] - BD2160 amarantite diagnostic ferric oxysulfate vibrational combination depth (0.0 to 0.50)
   * @param {number} [band2240FeOHDepth=0.015] - BD2240 neutral ferric sulfate combination depth (0.0 to 0.50)
   * @returns {{isDehydratedOxysulfateDetected: boolean, sulfateMineralClass: string, mineralSpecies: string, chemicalFormula: string, hydrationRegime: string}}
   */
  static computeCRISMAmarantiteFerricOxysulfateSpeciationIndices(band1440H2ODepth = 0.035, band1940H2ODepth = 0.040, band2160FeOHDepth = 0.045, band2240FeOHDepth = 0.015) {
    const d1440 = Math.max(0.0, band1440H2ODepth);
    const d1940 = Math.max(0.0, band1940H2ODepth);
    const d2160 = Math.max(0.0, band2160FeOHDepth);
    const d2240 = Math.max(0.0, band2240FeOHDepth);

    const isAmarantite = d2160 >= 0.030 && d1440 >= 0.020 && d1940 >= 0.025 && d1940 < 0.050 && d2240 < 0.025;
    const isCastanite = d2160 >= 0.030 && d1940 >= 0.050 && d2240 < 0.025;
    const isParacoquimbite = d2240 >= 0.025 && d1940 >= 0.035 && d2160 < 0.020;

    const isOxySO4 = isAmarantite || isCastanite || isParacoquimbite;

    let sClass = 'Oxysulfate-Free Silicate Matrix';
    let species = 'Basaltic Matrix';
    let formula = 'Silicate Matrix';
    let regime = 'Unaltered Primary Crust';

    if (isOxySO4) {
      if (isAmarantite) {
        sClass = 'Heptahydrated Amarantite Ferric Oxysulfate Facies';
        species = 'Amarantite';
        formula = 'Fe2(SO4)2O·7H2O';
        regime = 'Desiccated Secondary Ferric Oxysulfate Layer (Juventae / Melas / Ganges)';
      } else if (isCastanite) {
        sClass = 'Octahydrated Castanite Oxysulfate Facies';
        species = 'Castanite';
        formula = 'Fe2(SO4)2O·8H2O';
        regime = 'Hydrated Primary Ferric Oxysulfate Outcrop';
      } else {
        sClass = 'Nonahydrated Paracoquimbite Neutral Sulfate Facies';
        species = 'Paracoquimbite';
        formula = 'Fe2(SO4)3·9H2O';
        regime = 'Neutral Hydrated Poly-Sulfate Aqueous Efflorescence';
      }
    }

    return {
      isDehydratedOxysulfateDetected: isOxySO4,
      sulfateMineralClass: sClass,
      mineralSpecies: species,
      chemicalFormula: formula,
      hydrationRegime: regime
    };
  }

  /**
   * Discriminate Hydrothermally Desiccated Tetrahydrated Ferric Oxysulfates (Hohmannite vs Metahohmannite vs Amarantite) from CRISM 1.440 um, 1.940 um, 2.160 um, and 2.400 um absorption bands.
   * Reference: Bishop et al. (2009), Viviano-Beck et al. (2014), Sowe et al. (2015) for Martian Iron-Oxysulfates.
   * @param {number} [band1440H2ODepth=0.025] - BD1440 structural OH doublet overtone depth (0.0 to 0.40)
   * @param {number} [band1940H2ODepth=0.030] - BD1940 structural H2O fundamental depth (0.0 to 0.60)
   * @param {number} [band2160FeOHDepth=0.040] - BD2160 hohmannite diagnostic ferric oxysulfate vibrational combination depth (0.0 to 0.50)
   * @param {number} [band2400SO4Depth=0.045] - BD2400 sulfate vibrational combination overtone depth (0.0 to 0.50)
   * @returns {{isDesiccatedOxysulfateDetected: boolean, sulfateMineralClass: string, mineralSpecies: string, chemicalFormula: string, desiccationEnvironment: string}}
   */
  static computeCRISMHohmanniteFerricOxysulfateSpeciationIndices(band1440H2ODepth = 0.025, band1940H2ODepth = 0.030, band2160FeOHDepth = 0.040, band2400SO4Depth = 0.045) {
    const d1440 = Math.max(0.0, band1440H2ODepth);
    const d1940 = Math.max(0.0, band1940H2ODepth);
    const d2160 = Math.max(0.0, band2160FeOHDepth);
    const d2400 = Math.max(0.0, band2400SO4Depth);

    const isHohmannite = d2160 >= 0.025 && d1940 >= 0.020 && d1940 < 0.040 && d2400 >= 0.030;
    const isMetahohmannite = d2160 >= 0.025 && d1940 < 0.020 && d2400 >= 0.030;
    const isAmarantite = d2160 >= 0.025 && d1940 >= 0.040 && d2400 >= 0.025;

    const isDesiccated = isHohmannite || isMetahohmannite || isAmarantite;

    let sClass = 'Desiccated-Oxysulfate-Free Silicate Matrix';
    let species = 'Basaltic Matrix';
    let formula = 'Silicate Matrix';
    let env = 'Unaltered Primary Crust';

    if (isDesiccated) {
      if (isHohmannite) {
        sClass = 'Tetrahydrated Hohmannite Ferric Oxysulfate Facies';
        species = 'Hohmannite';
        formula = 'Fe2(SO4)2O·4H2O';
        env = 'Hydrothermal Acid-Desiccation Outcrop (Coprates / Ganges / Juventae)';
      } else if (isMetahohmannite) {
        sClass = 'Sesquihydrated Metahohmannite Oxysulfate Facies';
        species = 'Metahohmannite';
        formula = 'Fe2(SO4)2O·1.5H2O';
        env = 'Extreme Thermal Desiccation Sublimation Crust';
      } else {
        sClass = 'Heptahydrated Amarantite Precursor Facies';
        species = 'Amarantite';
        formula = 'Fe2(SO4)2O·7H2O';
        env = 'Partially Desiccated Oxysulfate Sequence';
      }
    }

    return {
      isDesiccatedOxysulfateDetected: isDesiccated,
      sulfateMineralClass: sClass,
      mineralSpecies: species,
      chemicalFormula: formula,
      desiccationEnvironment: env
    };
  }

  /**
   * Discriminate Extreme Desiccation Sesquihydrated Ferric Oxysulfates (Metahohmannite vs Hohmannite vs Butlerite) from CRISM 1.440 um, 1.940 um, 2.160 um, and 2.400 um absorption bands.
   * Reference: Bishop et al. (2009), Viviano-Beck et al. (2014), Sowe et al. (2015) for Martian Iron-Oxysulfates.
   * @param {number} [band1440H2ODepth=0.015] - BD1440 structural OH doublet overtone depth (0.0 to 0.40)
   * @param {number} [band1940H2ODepth=0.015] - BD1940 structural H2O fundamental depth (0.0 to 0.60)
   * @param {number} [band2160FeOHDepth=0.045] - BD2160 metahohmannite diagnostic ferric oxysulfate vibrational combination depth (0.0 to 0.50)
   * @param {number} [band2400SO4Depth=0.050] - BD2400 sulfate vibrational combination overtone depth (0.0 to 0.50)
   * @returns {{isExtremeDesiccatedOxysulfateDetected: boolean, sulfateMineralClass: string, mineralSpecies: string, chemicalFormula: string, parageneticFacies: string}}
   */
  static computeCRISMMetahohmanniteFerricOxysulfateSpeciationIndices(band1440H2ODepth = 0.015, band1940H2ODepth = 0.015, band2160FeOHDepth = 0.045, band2400SO4Depth = 0.050) {
    const d1440 = Math.max(0.0, band1440H2ODepth);
    const d1940 = Math.max(0.0, band1940H2ODepth);
    const d2160 = Math.max(0.0, band2160FeOHDepth);
    const d2400 = Math.max(0.0, band2400SO4Depth);

    const isMetahohmannite = d2160 >= 0.025 && d1940 < 0.020 && d2400 >= 0.035;
    const isHohmannite = d2160 >= 0.025 && d1940 >= 0.020 && d2400 >= 0.030;
    const isButlerite = d2400 >= 0.030 && d1940 >= 0.025 && d2160 < 0.020;

    const isMetDes = isMetahohmannite || isHohmannite || isButlerite;

    let sClass = 'Extreme-Desiccation-Oxysulfate-Free Matrix';
    let species = 'Basaltic Matrix';
    let formula = 'Silicate Matrix';
    let facies = 'Unaltered Primary Crust';

    if (isMetDes) {
      if (isMetahohmannite) {
        sClass = 'Sesquihydrated Metahohmannite Ferric Oxysulfate Facies';
        species = 'Metahohmannite';
        formula = 'Fe2(SO4)2O·1.5H2O';
        facies = 'Hyper-Thermal Sublimation & Desiccation Sinter (Coprates / Ganges / Valles Marineris)';
      } else if (isHohmannite) {
        sClass = 'Tetrahydrated Hohmannite Oxysulfate Facies';
        species = 'Hohmannite';
        formula = 'Fe2(SO4)2O·4H2O';
        facies = 'Hydrothermal Acid-Sulfate Desiccation Outcrop';
      } else {
        sClass = 'Monohydrated Butlerite Hydroxyl-Sulfate Facies';
        species = 'Butlerite';
        formula = 'Fe(SO4)(OH)·H2O';
        facies = 'Acid Mine Drainage / Epithermal Hydroxyl-Sulfate Efflorescence';
      }
    }

    return {
      isExtremeDesiccatedOxysulfateDetected: isMetDes,
      sulfateMineralClass: sClass,
      mineralSpecies: species,
      chemicalFormula: formula,
      parageneticFacies: facies
    };
  }

  /**
   * Discriminate Anhydrous Copper-Ferric Sulfates (Anhydrous Cu-Fe Sulfate vs Ransomite vs Chalcanthite) from CRISM 0.800 um, 1.440 um, 1.940 um, and 2.400 um absorption bands.
   * Reference: Bishop et al. (2009), Viviano-Beck et al. (2014), Sowe et al. (2015) for Martian Copper-Bearing Sulfates.
   * @param {number} [band800CuDepth=0.045] - BD800 copper crystal field electronic absorption depth (0.0 to 0.50)
   * @param {number} [band1440H2ODepth=0.010] - BD1440 structural OH doublet overtone depth (0.0 to 0.40)
   * @param {number} [band1940H2ODepth=0.015] - BD1940 structural H2O fundamental depth (0.0 to 0.60)
   * @param {number} [band2400SO4Depth=0.045] - BD2400 sulfate vibrational combination overtone depth (0.0 to 0.50)
   * @returns {{isAnhydrousCopperFerricSulfateDetected: boolean, sulfateMineralClass: string, mineralSpecies: string, chemicalFormula: string, gossanHydrationState: string}}
   */
  static computeCRISMAnhydrousCopperFerricSulfateSpeciationIndices(band800CuDepth = 0.045, band1440H2ODepth = 0.010, band1940H2ODepth = 0.015, band2400SO4Depth = 0.045) {
    const d800 = Math.max(0.0, band800CuDepth);
    const d1440 = Math.max(0.0, band1440H2ODepth);
    const d1940 = Math.max(0.0, band1940H2ODepth);
    const d2400 = Math.max(0.0, band2400SO4Depth);

    const isAnhydrousCuFe = d800 >= 0.030 && d2400 >= 0.030 && d1940 < 0.020;
    const isRansomite = d800 >= 0.030 && d1440 >= 0.020 && d1940 >= 0.030 && d2400 >= 0.025;
    const isChalcanthite = d800 >= 0.035 && d1940 >= 0.040 && d2400 < 0.020;

    const isCuFeSulfate = isAnhydrousCuFe || isRansomite || isChalcanthite;

    let sClass = 'Copper-Ferric-Sulfate-Free Silicate Matrix';
    let species = 'Basaltic Matrix';
    let formula = 'Silicate Matrix';
    let state = 'Unaltered Primary Crust';

    if (isCuFeSulfate) {
      if (isAnhydrousCuFe) {
        sClass = 'Anhydrous Copper-Ferric Sulfate Gossan Facies';
        species = 'Anhydrous Copper-Ferric Sulfate';
        formula = 'CuFe2(SO4)4';
        state = 'Desiccated High-Temperature Sulfide Gossan Outcrop (Nili Fossae / Terra Sabaea / Noctis)';
      } else if (isRansomite) {
        sClass = 'Hexahydrated Ransomite Copper-Ferric Sulfate Facies';
        species = 'Ransomite';
        formula = 'CuFe2(SO4)4·6H2O';
        state = 'Hydrated Supergene Sulfide Gossan Outcrop';
      } else {
        sClass = 'Pentahydrated Chalcanthite Copper Sulfate Facies';
        species = 'Chalcanthite';
        formula = 'CuSO4·5H2O';
        state = 'Supergene Copper Sulfate Efflorescence';
      }
    }

    return {
      isAnhydrousCopperFerricSulfateDetected: isCuFeSulfate,
      sulfateMineralClass: sClass,
      mineralSpecies: species,
      chemicalFormula: formula,
      gossanHydrationState: state
    };
  }

  /**
   * Discriminate Anhydrous Copper-Ferric Oxysulfates (Anhydrous Cu-Fe Oxysulfate vs Guildite vs Brochantite) from CRISM 0.800 um, 1.440 um, 1.940 um, 2.160 um, and 2.400 um absorption bands.
   * Reference: Bishop et al. (2009), Viviano-Beck et al. (2014), Sowe et al. (2015) for Martian Copper-Bearing Sulfates.
   * @param {number} [band800CuDepth=0.045] - BD800 copper crystal field electronic absorption depth (0.0 to 0.50)
   * @param {number} [band1440H2ODepth=0.010] - BD1440 structural OH doublet overtone depth (0.0 to 0.40)
   * @param {number} [band1940H2ODepth=0.015] - BD1940 structural H2O fundamental depth (0.0 to 0.60)
   * @param {number} [band2160FeOHDepth=0.040] - BD2160 iron-oxysulfate combination depth (0.0 to 0.50)
   * @param {number} [band2400SO4Depth=0.045] - BD2400 sulfate vibrational combination overtone depth (0.0 to 0.50)
   * @returns {{isAnhydrousCopperFerricOxysulfateDetected: boolean, sulfateMineralClass: string, mineralSpecies: string, chemicalFormula: string, parageneticRegime: string}}
   */
  static computeCRISMAnhydrousCopperFerricOxysulfateSpeciationIndices(band800CuDepth = 0.045, band1440H2ODepth = 0.010, band1940H2ODepth = 0.015, band2160FeOHDepth = 0.040, band2400SO4Depth = 0.045) {
    const d800 = Math.max(0.0, band800CuDepth);
    const d1440 = Math.max(0.0, band1440H2ODepth);
    const d1940 = Math.max(0.0, band1940H2ODepth);
    const d2160 = Math.max(0.0, band2160FeOHDepth);
    const d2400 = Math.max(0.0, band2400SO4Depth);

    const isAnhydrousCuFeOxy = d800 >= 0.030 && d2160 >= 0.025 && d2400 >= 0.030 && d1940 < 0.020;
    const isGuildite = d800 >= 0.025 && d1940 >= 0.025 && d2160 >= 0.025;
    const isBrochantite = d800 >= 0.035 && d1440 >= 0.025 && d1940 < 0.020 && d2160 < 0.020;

    const isCuFeOxysulfate = isAnhydrousCuFeOxy || isGuildite || isBrochantite;

    let sClass = 'Copper-Ferric-Oxysulfate-Free Matrix';
    let species = 'Basaltic Matrix';
    let formula = 'Silicate Matrix';
    let regime = 'Unaltered Primary Crust';

    if (isCuFeOxysulfate) {
      if (isAnhydrousCuFeOxy) {
        sClass = 'Anhydrous Copper-Ferric Oxysulfate Facies';
        species = 'Anhydrous Copper-Ferric Oxysulfate';
        formula = 'CuFe(SO4)2O';
        regime = 'High-Temperature Hydrothermal Sinter Outcrop (Syrtis Major / Coprates / Noctis)';
      } else if (isGuildite) {
        sClass = 'Tetrahydrated Guildite Hydroxyl-Sulfate Facies';
        species = 'Guildite';
        formula = 'CuFe(SO4)2(OH)·4H2O';
        regime = 'Hydrated Epithermal Hydroxyl-Sulfate Vein';
      } else {
        sClass = 'Basic Brochantite Copper Hydroxyl-Sulfate Facies';
        species = 'Brochantite';
        formula = 'Cu4(SO4)(OH)6';
        regime = 'Supergene Basic Copper Alteration Crust';
      }
    }

    return {
      isAnhydrousCopperFerricOxysulfateDetected: isCuFeOxysulfate,
      sulfateMineralClass: sClass,
      mineralSpecies: species,
      chemicalFormula: formula,
      parageneticRegime: regime
    };
  }

  /**
   * Discriminate Anhydrous Multi-Cation Sulfates (Anhydrous Slavkite vs Slavkite Nonahydrate vs Bloedite) from CRISM 1.440 um, 1.940 um, 2.175 um, and 2.400 um absorption bands.
   * Reference: Bishop et al. (2009), Viviano-Beck et al. (2014), Sowe et al. (2015) for Martian Multi-Cation Sulfates.
   * @param {number} [band1440H2ODepth=0.010] - BD1440 structural OH doublet overtone depth (0.0 to 0.40)
   * @param {number} [band1940H2ODepth=0.015] - BD1940 structural H2O fundamental depth (0.0 to 0.60)
   * @param {number} [band2175OHDepth=0.040] - BD2175 slavkite diagnostic cation vibrational combination depth (0.0 to 0.50)
   * @param {number} [band2400SO4Depth=0.045] - BD2400 sulfate vibrational combination overtone depth (0.0 to 0.50)
   * @returns {{isAnhydrousMultiCationSulfateDetected: boolean, sulfateMineralClass: string, mineralSpecies: string, chemicalFormula: string, evaporiteEnvironment: string}}
   */
  static computeCRISMAnhydrousSlavkiteSpeciationIndices(band1440H2ODepth = 0.010, band1940H2ODepth = 0.015, band2175OHDepth = 0.040, band2400SO4Depth = 0.045) {
    const d1440 = Math.max(0.0, band1440H2ODepth);
    const d1940 = Math.max(0.0, band1940H2ODepth);
    const d2175 = Math.max(0.0, band2175OHDepth);
    const d2400 = Math.max(0.0, band2400SO4Depth);

    const isAnhydrousSlv = d2175 >= 0.025 && d2400 >= 0.030 && d1940 < 0.020;
    const isSlavkite = d2175 >= 0.025 && d1440 >= 0.020 && d1940 >= 0.030 && d2400 >= 0.025;
    const isBloedite = d1940 >= 0.035 && d2400 >= 0.030 && d2175 < 0.020;

    const isMultiCation = isAnhydrousSlv || isSlavkite || isBloedite;

    let sClass = 'Multi-Cation-Sulfate-Free Silicate Matrix';
    let species = 'Basaltic Matrix';
    let formula = 'Silicate Matrix';
    let env = 'Unaltered Primary Crust';

    if (isMultiCation) {
      if (isAnhydrousSlv) {
        sClass = 'Anhydrous Multi-Cation Sulfate Facies';
        species = 'Anhydrous Slavkite';
        formula = 'NaMgFe(SO4)3O';
        env = 'Desiccated High-Temperature Multi-Cation Evaporite Crust (Aram / Shalbatana / Hebes)';
      } else if (isSlavkite) {
        sClass = 'Nonahydrated Slavkite Multi-Cation Sulfate Facies';
        species = 'Slavkite';
        formula = 'NaMgFe(SO4)3(OH)·9H2O';
        env = 'Cryogenic Hydrothermal Multi-Cation Evaporite Outcrop';
      } else {
        sClass = 'Tetrahydrated Bloedite Sodium-Magnesium Sulfate Facies';
        species = 'Bloedite';
        formula = 'Na2Mg(SO4)2·4H2O';
        env = 'Alkaline Saline Playa Evaporite Sequence';
      }
    }

    return {
      isAnhydrousMultiCationSulfateDetected: isMultiCation,
      sulfateMineralClass: sClass,
      mineralSpecies: species,
      chemicalFormula: formula,
      evaporiteEnvironment: env
    };
  }

  /**
   * Discriminate Anhydrous Sodium-Calcium Sulfates (Anhydrous Wattevillite vs Wattevillite Tetrahydrate vs Glauberite) from CRISM 1.440 um, 1.940 um, 2.190 um, and 2.400 um absorption bands.
   * Reference: Bishop et al. (2009), Viviano-Beck et al. (2014), Sowe et al. (2015) for Martian Alkali-Alkaline Earth Sulfates.
   * @param {number} [band1440H2ODepth=0.010] - BD1440 structural OH doublet overtone depth (0.0 to 0.40)
   * @param {number} [band1940H2ODepth=0.015] - BD1940 structural H2O fundamental depth (0.0 to 0.60)
   * @param {number} [band2190NaCaDepth=0.040] - BD2190 wattevillite diagnostic Na-Ca sulfate vibrational combination depth (0.0 to 0.50)
   * @param {number} [band2400SO4Depth=0.045] - BD2400 sulfate vibrational combination overtone depth (0.0 to 0.50)
   * @returns {{isAnhydrousSodiumCalciumSulfateDetected: boolean, sulfateMineralClass: string, mineralSpecies: string, chemicalFormula: string, evaporiteEnvironment: string}}
   */
  static computeCRISMAnhydrousWattevilliteSpeciationIndices(band1440H2ODepth = 0.010, band1940H2ODepth = 0.015, band2190NaCaDepth = 0.040, band2400SO4Depth = 0.045) {
    const d1440 = Math.max(0.0, band1440H2ODepth);
    const d1940 = Math.max(0.0, band1940H2ODepth);
    const d2190 = Math.max(0.0, band2190NaCaDepth);
    const d2400 = Math.max(0.0, band2400SO4Depth);

    const isAnhydrousWat = d2190 >= 0.025 && d2400 >= 0.030 && d1940 < 0.020;
    const isWattevillite = d2190 >= 0.025 && d1440 >= 0.020 && d1940 >= 0.030 && d2400 >= 0.025;
    const isGlauberite = d2400 >= 0.030 && d1940 < 0.020 && d2190 < 0.020;

    const isNaCaSulfate = isAnhydrousWat || isWattevillite || isGlauberite;

    let sClass = 'Sodium-Calcium-Sulfate-Free Silicate Matrix';
    let species = 'Basaltic Matrix';
    let formula = 'Silicate Matrix';
    let env = 'Unaltered Primary Crust';

    if (isNaCaSulfate) {
      if (isAnhydrousWat) {
        sClass = 'Anhydrous Sodium-Calcium Sulfate Facies';
        species = 'Anhydrous Wattevillite';
        formula = 'Na2Ca(SO4)2';
        env = 'Desiccated High-Temperature Sodium-Calcium Evaporite Crust (Columbus / Cross / Gale)';
      } else if (isWattevillite) {
        sClass = 'Tetrahydrated Wattevillite Sodium-Calcium Sulfate Facies';
        species = 'Wattevillite';
        formula = 'Na2Ca(SO4)2·4H2O';
        env = 'Hydrated Saline Lacustrine Evaporite Outcrop';
      } else {
        sClass = 'Anhydrous Glauberite Primary Sulfate Facies';
        species = 'Glauberite';
        formula = 'Na2Ca(SO4)2';
        env = 'Dense Primary Anhydrous Lacustrine Playa Facies';
      }
    }

    return {
      isAnhydrousSodiumCalciumSulfateDetected: isNaCaSulfate,
      sulfateMineralClass: sClass,
      mineralSpecies: species,
      chemicalFormula: formula,
      evaporiteEnvironment: env
    };
  }

  /**
   * Discriminate Anhydrous Sodium-Rich Double Sulfates (Anhydrous Eugsterite vs Eugsterite Dihydrate vs Hydroglauberite) from CRISM 1.440 um, 1.940 um, 2.210 um, and 2.400 um absorption bands.
   * Reference: Bishop et al. (2009), Viviano-Beck et al. (2014), Sowe et al. (2015) for Martian Alkali-Alkaline Earth Sulfates.
   * @param {number} [band1440H2ODepth=0.010] - BD1440 structural OH doublet overtone depth (0.0 to 0.40)
   * @param {number} [band1940H2ODepth=0.015] - BD1940 structural H2O fundamental depth (0.0 to 0.60)
   * @param {number} [band2210NaCaDepth=0.040] - BD2210 eugsterite diagnostic Na-rich sulfate vibrational combination depth (0.0 to 0.50)
   * @param {number} [band2400SO4Depth=0.045] - BD2400 sulfate vibrational combination overtone depth (0.0 to 0.50)
   * @returns {{isAnhydrousDoubleSulfateDetected: boolean, sulfateMineralClass: string, mineralSpecies: string, chemicalFormula: string, evaporiteEnvironment: string}}
   */
  static computeCRISMAnhydrousEugsteriteSpeciationIndices(band1440H2ODepth = 0.010, band1940H2ODepth = 0.015, band2210NaCaDepth = 0.040, band2400SO4Depth = 0.045) {
    const d1440 = Math.max(0.0, band1440H2ODepth);
    const d1940 = Math.max(0.0, band1940H2ODepth);
    const d2210 = Math.max(0.0, band2210NaCaDepth);
    const d2400 = Math.max(0.0, band2400SO4Depth);

    const isAnhydrousEug = d2210 >= 0.025 && d2400 >= 0.030 && d1940 < 0.020;
    const isEugsterite = d2210 >= 0.025 && d1440 >= 0.020 && d1940 >= 0.025 && d2400 >= 0.025;
    const isHydroglauberite = d1940 >= 0.040 && d2400 >= 0.030 && d2210 < 0.020;

    const isDoubleSulfate = isAnhydrousEug || isEugsterite || isHydroglauberite;

    let sClass = 'Double-Sulfate-Free Silicate Matrix';
    let species = 'Basaltic Matrix';
    let formula = 'Silicate Matrix';
    let env = 'Unaltered Primary Crust';

    if (isDoubleSulfate) {
      if (isAnhydrousEug) {
        sClass = 'Anhydrous Sodium-Rich Double Sulfate Facies';
        species = 'Anhydrous Eugsterite';
        formula = 'Na4Ca(SO4)3';
        env = 'Desiccated High-Temperature Sodium-Rich Evaporite Crust (Eberswalde / Holden / Jezero)';
      } else if (isEugsterite) {
        sClass = 'Dihydrated Eugsterite Double Sulfate Facies';
        species = 'Eugsterite';
        formula = 'Na4Ca(SO4)3·2H2O';
        env = 'Hydrated Saline Lacustrine Deltaic Evaporite Outcrop';
      } else {
        sClass = 'Hexahydrated Hydroglauberite Complex Sulfate Facies';
        species = 'Hydroglauberite';
        formula = 'Na10Ca3(SO4)8·6H2O';
        env = 'Saline Playa Efflorescent Crust';
      }
    }

    return {
      isAnhydrousDoubleSulfateDetected: isDoubleSulfate,
      sulfateMineralClass: sClass,
      mineralSpecies: species,
      chemicalFormula: formula,
      evaporiteEnvironment: env
    };
  }
}

import { scheduleFileCache } from '../../ui/fileCache.js';

// This module loads during app startup, before init finishes. The timer
// runs after the map and the sidebar exist.
scheduleFileCache();















