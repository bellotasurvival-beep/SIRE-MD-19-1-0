// --- SEMANTIC VERSIONING ---
const APP_VERSION = "v19.1.0"; // Implementado modal personalizado para activar pantalla completa en avisos.

// --- INICIO FUNCIONES DE PANTALLA COMPLETA ---

function requestFullscreen() {
    // Solo intentar entrar en pantalla completa si no estamos ya en ella
    if (!document.fullscreenElement) {
        const elem = document.documentElement;
        if (elem.requestFullscreen) {
            elem.requestFullscreen().catch(err => console.error(`Error al intentar entrar en pantalla completa: ${err.message} (${err.name})`));
        } else if (elem.mozRequestFullScreen) { // Firefox
            elem.mozRequestFullScreen();
        } else if (elem.webkitRequestFullscreen) { // Chrome, Safari y Opera
            elem.webkitRequestFullscreen();
        } else if (elem.msRequestFullscreen) { // IE/Edge
            elem.msRequestFullscreen();
        }
    }
}

// --- FIN FUNCIONES DE PANTALLA COMPLETA ---


// --- INICIO: LÓGICA DEL MODAL PERSONALIZADO (NUEVO) ---
function showCustomAlert(options) {
    const { title, message, buttons } = options;
    const modal = document.getElementById('custom-alert-modal');
    const overlay = document.getElementById('custom-alert-overlay');
    const titleEl = document.getElementById('custom-alert-title');
    const messageEl = document.getElementById('custom-alert-message');
    const buttonsEl = document.getElementById('custom-alert-buttons');

    if (!modal || !overlay || !titleEl || !messageEl || !buttonsEl) {
        console.error('Elementos del modal personalizado no encontrados. Usando alert nativo.');
        alert(message);
        return Promise.resolve();
    }

    return new Promise(resolve => {
        titleEl.textContent = title;
        messageEl.textContent = message;
        buttonsEl.innerHTML = '';

        buttons.forEach(btnInfo => {
            const button = document.createElement('button');
            button.textContent = btnInfo.text;
            button.className = btnInfo.class;
            button.addEventListener('click', () => {
                requestFullscreen(); // ¡Aquí está la magia!
                appHasEnteredFullscreen = true;
                modal.style.display = 'none';
                overlay.style.display = 'none';
                resolve(btnInfo.value);
            });
            buttonsEl.appendChild(button);
        });

        modal.style.display = 'block';
        overlay.style.display = 'block';
    });
}

function customAlert(message, title = 'Aviso') {
    return showCustomAlert({
        title,
        message,
        buttons: [
            { text: 'Aceptar', class: 'ok-btn', value: true }
        ]
    });
}

function customConfirm(message, title = 'Confirmar') {
    return showCustomAlert({
        title,
        message,
        buttons: [
            { text: 'Cancelar', class: 'cancel-btn', value: false },
            { text: 'Aceptar', class: 'ok-btn', value: true }
        ]
    });
}
// --- FIN: LÓGICA DEL MODAL PERSONALIZADO ---

window.addEventListener('load', function() {
    setTimeout(function() {
        var loadingScreen = document.getElementById('loading-screen');
        if (loadingScreen) {
            loadingScreen.style.opacity = '0';
            loadingScreen.style.transition = 'opacity 0.5s ease';
            setTimeout(function() {
                loadingScreen.style.display = 'none';
            }, 500);
        }
    }, 500); 
});

// --- DATA MANAGEMENT ---
const defaultTrainRoutes = {};
const defaultSpecialStops = {
    facultativa: [],
    ot: [],
    microbus: [],
    autobus: [],
    facultativaOt: [],
    facultativaAutobus: []
};
let trainRoutes = {};
let specialStops = {};
let currentServiceData = {};
let currentSortCriteria = 'id';
let currentSortDirection = 'asc';

// --- MULTI-SELECT ---
let isMultiSelectModeActive = false;
let selectedSeats = new Set();
let longPressTimer;
let wasLongPress = false;


// --- INICIO: NUEVAS VARIABLES MODO RÁPIDO ---
let currentInterventionMode = 'normal'; // 'normal' o 'fast'
let activeFastModeAction = { special: null, stop: null }; // Objeto para manejar acciones combinadas
// --- FIN: NUEVAS VARIABLES MODO RÁPIDO ---


const trainIdSelect = document.getElementById('trainIdSelect');
const loadTrainButton = document.getElementById('loadTrainButton');
const seatsContainer = document.getElementById('seatsContainer');
const standingSection = document.getElementById('standingSection');
const paradasContent = document.getElementById('paradasContent');
const totalContainer = document.getElementById('totalContainer');
const searchBox = document.getElementById('searchBox');
const mainSearchButton = document.getElementById('searchButton'); 
const resetAllButton = document.getElementById('resetAllButton');
const invertStopsButton = document.getElementById('invertStopsButton');
const toggleSeatsButton = document.getElementById('toggleSeatsButton');
const autoFoldButton = document.getElementById('autoFoldButton');
const showSeatsButtons = document.querySelectorAll('.showSeatsButton');
const legendButton = document.getElementById('legendButton');
const legendModal = document.getElementById('legendModal');
const closeLegend = document.getElementById('closeLegend');
const firstSeatButton = document.getElementById('firstSeatButton');
const prevJumpButton = document.getElementById('prevJumpButton');
const nextJumpButton = document.getElementById('nextJumpButton');
const lastSeatButton = document.getElementById('lastSeatButton');
const mainSection = document.getElementById('mainSection');
const plantillasSection = document.getElementById('plantillasSection');
const plantillaContent = document.getElementById('plantillaContent');
const gestionTrenesSection = document.getElementById('gestionTrenesSection');
const gestionTrenesUIContainer = document.getElementById('gestionTrenesUIContainer');
const sidebar = document.getElementById('sidebar');
const sidebarOverlay = document.getElementById('sidebarOverlay');
const hamburgerMenu = document.getElementById('hamburgerMenu');
const sidebarIntervencionButton = document.getElementById('sidebarIntervencionButton');
const sidebarPlantillasButton = document.getElementById('sidebarPlantillasButton');
const sidebarGestionTrenesButton = document.getElementById('sidebarGestionTrenesButton');
const desktopSection = document.getElementById('desktopSection'); // Escritorio
const lockScreenButton = document.getElementById('lockScreenButton');
const screenLockOverlay = document.getElementById('screenLockOverlay');

// --- INICIO: ELEMENTOS MODO RÁPIDO Y CONTROLES DE PLANTILLA (ACTUALIZADO) ---
const interventionModeToggle = document.getElementById('interventionModeToggle');
const normalModeSection = document.getElementById('normalModeSection');
const fastModeSection = document.getElementById('fastModeSection');
const fastModeSeatLayout = document.getElementById('fastModeSeatLayout');
const fastModeTotalContainer = document.getElementById('fastModeTotalContainer');
const fastModeControlsContainer = document.getElementById('fastModeControlsContainer');
const otherStopsModal = document.getElementById('otherStopsModal');
const otherStopsModalOverlay = document.getElementById('otherStopsModalOverlay');
const closeOtherStopsModalBtn = document.getElementById('closeOtherStopsModal');

// Nuevos elementos para la reubicación
const interventionFooter = document.getElementById('intervention-footer');
const headerNavigationControls = document.querySelector('#intervention-header .navigation');
const fastModeStopsHeader = document.getElementById('fastModeStopsHeader');
const fastModeActionsFooter = document.getElementById('fast-mode-actions-footer');
// --- FIN: ELEMENTOS MODO RÁPIDO (ACTUALIZADO) ---


// --- INICIO: ELEMENTOS MODAL INFO ASIENTO ---
const seatInfoModal = document.getElementById('seatInfoModal');
const seatInfoModalOverlay = document.getElementById('seatInfoModalOverlay');
const closeSeatInfoModalBtn = document.getElementById('closeSeatInfoModal');
// --- FIN: ELEMENTOS MODAL INFO ASIENTO ---

// Seleccionamos los botones por clase para que funcionen en ambas vistas
const invertPlantillaBtns = document.querySelectorAll('.js-invert-plantilla'); 
const invertHorizontalBtns = document.querySelectorAll('.js-invert-horizontal'); 
const shiftLeftColumnsDownBtns = document.querySelectorAll('.js-shift-left-down'); 
const shiftLeftColumnsUpBtns = document.querySelectorAll('.js-shift-left-up');   


let currentTrain = "";
let stopsInverted = false;
let isSeatsExpanded = true; 
let isAutoFoldEnabled = true;
let lastActivePlantilla = ""; 
let isPlantillaInverted = false; 
let isSeatsHorizontallyInverted = false; 
let leftColumnShiftOffset = 0; 
let areSeatsInverted = false; 
let unmarkedHistory = [];
let activeStopFilter = null;
let jumpSize = 30;
let appHasEnteredFullscreen = false; // Flag para controlar la re-entrada a pantalla completa
window.lastClickedSeat = null; 
window.cameFromPlantilla = false;

// Variables para la selección múltiple en la Plantilla
let isPlantillaMultiSelectActive = false;
let plantillaSelectedSeats = new Set();
let plantillaLongPressTimer;
let plantillaWasLongPress = false;

// Variable para el desbloqueo de pantalla
let lastTap = 0;

function initializeApp() {
    loadTrainDataFromStorage();
    populateTrainSelector();
    setupScreenLock();
    setupReenterFullscreenPrompt();
    const savedMode = localStorage.getItem('sire_lastInterventionMode');
    if (savedMode) {
        currentInterventionMode = savedMode;
        if (interventionModeToggle) {
            interventionModeToggle.checked = (savedMode === 'fast');
        }
    }

    if (interventionModeToggle) {
        interventionModeToggle.addEventListener('change', () => {
            currentInterventionMode = interventionModeToggle.checked ? 'fast' : 'normal';
            localStorage.setItem('sire_lastInterventionMode', currentInterventionMode);
            toggleInterventionModeView();
        });
    }
    if(closeOtherStopsModalBtn) closeOtherStopsModalBtn.addEventListener('click', closeOtherStopsModal);
    if(otherStopsModalOverlay) otherStopsModalOverlay.addEventListener('click', closeOtherStopsModal);
    if (closeSeatInfoModalBtn) closeSeatInfoModalBtn.addEventListener('click', closeSeatInfoModal);
    if (seatInfoModalOverlay) seatInfoModalOverlay.addEventListener('click', closeSeatInfoModal);
    
    // Listener para el botón de pantalla completa eliminado

    const globalMaxSeats = localStorage.getItem('sire_globalMaxSeats');
    if (globalMaxSeats) {
        document.getElementById('maxSeats').value = globalMaxSeats;
    }

    const lastSelectedTrain = localStorage.getItem('lastSelectedTrain');
    if (lastSelectedTrain && trainRoutes[lastSelectedTrain]) {
        if(trainIdSelect) trainIdSelect.value = lastSelectedTrain;
    } else { 
        const savedSettingsForNullTrain = loadGenericPlantillaSettings();
        isPlantillaInverted = savedSettingsForNullTrain.isPlantillaInverted;
        isSeatsHorizontallyInverted = savedSettingsForNullTrain.isSeatsHorizontallyInverted;
        leftColumnShiftOffset = savedSettingsForNullTrain.leftColumnShiftOffset;
        updateAllPlantillaControlButtonsState(); 
    }

    clearAllContent();
    if (Object.keys(trainRoutes).length === 0) {
        if(seatsContainer) seatsContainer.innerHTML = '<p style="text-align: center; width: 100%; margin-top: 20px; font-weight: bold;">No hay trenes. Vaya a "Gestión" para añadir uno.</p>';
    } else {
        // No mostramos mensaje aquí, el escritorio lo hará.
    }
    
    const maxSeatsInput = document.getElementById('maxSeats');
    if (maxSeatsInput) maxSeatsInput.addEventListener('change', handleMaxSeatsChange);
    
    initializeAllAccordions(); 
    setupCheckboxSizeControls();
    setupLabelSizeControls();
    setupJumpSizeControls();
    setupSeatIconSizeControls();
    fixAccordionIssue(); 
    applyUniformButtonStyle();
    initializePlantillaGlobalButtons(); 

     // Poblar la versión en todos los lugares donde aparezca (sidebar y escritorio)
    document.querySelectorAll('.version').forEach(versionElement => {
        versionElement.textContent = APP_VERSION;
    });

    if (sidebarIntervencionButton) sidebarIntervencionButton.addEventListener('click', () => { switchToView('intervencion'); closeSidebar(); });
    if (sidebarPlantillasButton) sidebarPlantillasButton.addEventListener('click', () => { switchToView('plantillas'); closeSidebar(); });
    if (sidebarGestionTrenesButton) sidebarGestionTrenesButton.addEventListener('click', () => { switchToView('gestion'); closeSidebar(); });

    if (mainSearchButton && searchBox) {
        mainSearchButton.addEventListener('click', async function() {
            if (!currentTrain) {
                await customAlert("Primero debe cargar un tren.");
                return;
            }
            const searchValue = searchBox.value.trim(); 
            if (!searchValue) return; 
            const seatNumber = parseInt(searchValue);
            
            window.lastClickedSeat = seatNumber; 
            
            let targetSeat;

            if (currentInterventionMode === 'normal') {
                showAllSeats();
                if (seatNumber >= 301 && seatNumber <= 315) {
                    targetSeat = document.querySelector(`.standing-seat[data-seat="${seatNumber}"]`);
                    const standingContent = document.getElementById('standingContent');
                    const standingToggle = document.getElementById('standingToggle');
                    if (standingContent && standingContent.style.display === 'none') {
                        standingContent.style.display = 'block';
                        if(standingToggle) standingToggle.textContent = '▲';
                    }
                } else {
                    targetSeat = document.querySelector(`.seat:not(.standing-seat)[data-seat="${seatNumber}"]`);
                }
            } else { 
                targetSeat = document.querySelector(`#fastModeSeatLayout .trd-seat[data-seat="${seatNumber}"]`);
            }

            if (targetSeat) {
                if (currentInterventionMode === 'normal') {
                    const stopsDiv = targetSeat.querySelector('.stops');
                    if (stopsDiv) {
                        stopsDiv.style.display = 'block';
                        stopsDiv.querySelectorAll('.stop-checkbox').forEach(cb => cb.style.display = 'flex');
                    }
                }
                
                if (window.cameFromPlantilla) {
                     createBackToTemplateButton(targetSeat, seatNumber);
                     window.cameFromPlantilla = false;
                }
                
                targetSeat.scrollIntoView({ behavior: 'smooth', block: 'center' });
                
                const seatNumberElem = targetSeat.classList.contains('trd-seat') ? targetSeat : targetSeat.querySelector('.seat-number, .standing-number');
                if (seatNumberElem) {
                    const originalBackground = seatNumberElem.style.backgroundColor;
                    seatNumberElem.style.transition = 'background-color 0.5s ease, transform 0.2s ease';
                    seatNumberElem.style.backgroundColor = '#ffeb3b'; 
                    seatNumberElem.style.transform = 'scale(1.1)';
                    setTimeout(() => { 
                        if(seatNumberElem) {
                            seatNumberElem.style.backgroundColor = originalBackground; 
                            seatNumberElem.style.transform = 'scale(1)';
                        }
                    }, 1500);
                }
            } else {
                await customAlert(`Asiento ${seatNumber} no encontrado.`);
            }
            if(searchBox) searchBox.value = ''; 
        });
    }
    switchToView('desktop'); 
}

function setupReenterFullscreenPrompt() {
    const reenterBtn = document.getElementById('reenter-fullscreen-btn');
    const prompt = document.getElementById('reenter-fullscreen-prompt');

    if (reenterBtn && prompt) {
        reenterBtn.addEventListener('click', () => {
            requestFullscreen();
            prompt.style.display = 'none';
        });
    }

    document.addEventListener('visibilitychange', () => {
        if (appHasEnteredFullscreen && document.visibilityState === 'visible' && !document.fullscreenElement && prompt) {
            prompt.style.display = 'flex';
        }
    });
}

function populateTrainSelector() {
    if (!trainIdSelect) return;
    const lastSelected = trainIdSelect.value || localStorage.getItem('lastSelectedTrain');
    trainIdSelect.innerHTML = ''; // Clear it

    const defaultOption = document.createElement('option');
    defaultOption.value = "";
    defaultOption.textContent = "Seleccione un tren...";
    defaultOption.disabled = true;
    trainIdSelect.appendChild(defaultOption);

    const trainIds = Object.keys(trainRoutes).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

    if (trainIds.length === 0) {
        defaultOption.textContent = "No hay trenes";
    } else {
        trainIds.forEach(id => {
            const option = document.createElement('option');
            option.value = id;
            option.textContent = id; // Mostrar solo el ID
            trainIdSelect.appendChild(option);
        });
    }
    
    if (lastSelected && trainRoutes[lastSelected]) {
        trainIdSelect.value = lastSelected;
    } else {
        trainIdSelect.selectedIndex = 0;
    }
}

function clearAllContent() {
    if(seatsContainer) seatsContainer.innerHTML = '';
    const standingContentDiv = document.getElementById('standingContent'); 
    if(standingContentDiv) standingContentDiv.innerHTML = '';
    if(paradasContent) paradasContent.innerHTML = '';
    if (totalContainer) totalContainer.innerHTML = '';
    const templateTotals = document.getElementById('templateTotalsContainer'); 
    if (templateTotals) templateTotals.innerHTML = '';
    if (fastModeTotalContainer) fastModeTotalContainer.innerHTML = '';
    if (fastModeSeatLayout) fastModeSeatLayout.innerHTML = '';


    const trainNameDisplay = document.getElementById('train-name-display');
    if (trainNameDisplay) {
        trainNameDisplay.style.display = 'none';
        const loadedTrainNameSpan = document.getElementById('loadedTrainName');
        if(loadedTrainNameSpan) loadedTrainNameSpan.textContent = '';
    }
}

function initializePlantillaGlobalButtons() {
    const handleUpdate = () => {
        if (plantillasSection.style.display === 'block' && lastActivePlantilla) {
            regenerateActiveTemplate();
        }
        if (currentInterventionMode === 'fast') {
            renderFastModeUI();
        }
        saveCurrentPlantillaSettings();
        updateAllPlantillaControlButtonsState();
    };

    invertPlantillaBtns.forEach(btn => btn.addEventListener('click', () => {
        isPlantillaInverted = !isPlantillaInverted;
        handleUpdate();
    }));
    
    invertHorizontalBtns.forEach(btn => btn.addEventListener('click', () => {
        isSeatsHorizontallyInverted = !isSeatsHorizontallyInverted;
        handleUpdate();
    }));
    
    shiftLeftColumnsDownBtns.forEach(btn => btn.addEventListener('click', () => {
        leftColumnShiftOffset--;
        handleUpdate();
    }));
    
    shiftLeftColumnsUpBtns.forEach(btn => btn.addEventListener('click', () => {
        leftColumnShiftOffset++;
        handleUpdate();
    }));
    
    updateAllPlantillaControlButtonsState(); 
}


async function handleMaxSeatsChange() {
    localStorage.setItem('sire_globalMaxSeats', document.getElementById('maxSeats').value);
    const newMaxSeats = parseInt(document.getElementById('maxSeats').value);
    if (isNaN(newMaxSeats) || newMaxSeats < 1) {
        await customAlert("Número de asientos inválido.");
        const savedData = localStorage.getItem(`sireData_${currentTrain}`);
        if (savedData) {
            document.getElementById('maxSeats').value = JSON.parse(savedData).settings.maxSeats || 265;
        } else {
            document.getElementById('maxSeats').value = localStorage.getItem('sire_globalMaxSeats') || 265;
        }
        return;
    }
    if (currentTrain) {
        createSeats();
        if (currentInterventionMode === 'fast') renderFastModeUI();
        if (plantillasSection.style.display === 'block' && lastActivePlantilla) {
            regenerateActiveTemplate();
        }
        updateAllTotals();
        saveDataToLocalStorage();
    }
}

function fixAccordionIssue() {
    const resetBtn = document.getElementById('resetAppButton');
    if (resetBtn) {
        const newResetBtn = resetBtn.cloneNode(true);
        resetBtn.parentNode.replaceChild(newResetBtn, resetBtn);
        newResetBtn.addEventListener('click', async function() {
            if (await customConfirm("¿Estás seguro de que deseas reiniciar el servicio actual?")) {
                const loadingIndicator = document.createElement('div');
                loadingIndicator.id = 'loadingResetIndicator';
                loadingIndicator.style.cssText = 'position: fixed; top: 0; left: 0; width: 100%; height: 100%; background-color: rgba(0, 0, 0, 0.5); z-index: 9999; display: flex; justify-content: center; align-items: center;';
                loadingIndicator.innerHTML = `<div style="background: white; padding: 20px; border-radius: 10px; text-align: center;"><h3>Reiniciando...</h3><div style="width: 50px; height: 50px; border: 5px solid #4CAF50; border-radius: 50%; border-top-color: transparent; animation: spin 1s linear infinite; margin: 20px auto;"></div></div>`;
                document.body.appendChild(loadingIndicator);
                try {
                    const trainIdToReset = currentTrain; // Usar el tren actual
                    if (trainIdToReset) {
                        localStorage.removeItem(`sireData_${trainIdToReset}`);
                        localStorage.removeItem(getPlantillaSettingsKey(trainIdToReset)); 
                    }
                    localStorage.setItem('lastSelectedTrain', '');
                    localStorage.removeItem(getPlantillaSettingsKey(null)); 

                    setTimeout(async function() {
                        if (trainIdSelect) trainIdSelect.value = '';
                        currentTrain = "";
                        currentServiceData = {};

                        clearAllContent();
                         if (Object.keys(trainRoutes).length === 0) {
                           if(seatsContainer) seatsContainer.innerHTML = '<p style="text-align: center; width: 100%; margin-top: 20px; font-weight: bold;">No hay trenes. Vaya a "Gestión" para añadir uno.</p>';
                         } else {
                           // No ponemos mensaje, se irá al escritorio
                         }

                        stopsInverted = false;
                        areSeatsInverted = false; 
                        activeStopFilter = null;

                        const defaultPlantillaSettings = loadGenericPlantillaSettings(true); 
                        isPlantillaInverted = defaultPlantillaSettings.isPlantillaInverted;
                        isSeatsHorizontallyInverted = defaultPlantillaSettings.isSeatsHorizontallyInverted;
                        leftColumnShiftOffset = defaultPlantillaSettings.leftColumnShiftOffset;
                        updateAllPlantillaControlButtonsState(); 

                        isAutoFoldEnabled = true;
                        updateInvertButtonState(); 
                        if (autoFoldButton) {
                            autoFoldButton.classList.add('active');
                            autoFoldButton.innerHTML = '⚪ Plegado auto <strong>ON</strong>';
                        }
                        
                        switchToView('desktop'); // Ir al escritorio
                        
                        if (plantillaContent) plantillaContent.innerHTML = '';
                        window.lastActivePlantilla = ""; 

                        loadingIndicator.remove();
                        closeSidebar();
                        await customAlert('Servicio reiniciado correctamente');
                    }, 800);
                } catch (error) {
                    console.error('Error al reiniciar el servicio:', error);
                    if (loadingIndicator) loadingIndicator.remove();
                    await customAlert('Error al reiniciar el servicio.');
                }
            }
        });
    }
}
function loadTrainDataFromStorage() {
    const storedTrains = localStorage.getItem('userTrainRoutes');
    if (storedTrains) {
        trainRoutes = JSON.parse(storedTrains);
        let needsSave = false;
        for (const trainId in trainRoutes) {
            if (trainRoutes[trainId].stops && trainRoutes[trainId].stops.length > 0) {
                if (typeof trainRoutes[trainId].stops[0] === 'string') { // Migración antigua
                    console.log(`Migrando paradas para el tren ${trainId} (string a objeto)...`);
                    trainRoutes[trainId].stops = trainRoutes[trainId].stops.map(stopName => ({ name: stopName, bold: false, frequent: false }));
                    needsSave = true;
                } else if (typeof trainRoutes[trainId].stops[0].frequent === 'undefined') { // Migración nueva para 'frequent'
                     console.log(`Añadiendo propiedad 'frequent' a las paradas del tren ${trainId}...`);
                     trainRoutes[trainId].stops.forEach(stop => stop.frequent = false);
                     needsSave = true;
                }
            }
        }
        if (needsSave) {
            console.log("Guardando estructura de paradas actualizada con propiedad 'frequent'.");
            saveManagedTrainData();
        }
    } else {
        trainRoutes = JSON.parse(JSON.stringify(defaultTrainRoutes));
        localStorage.setItem('userTrainRoutes', JSON.stringify(trainRoutes));
    }

    const storedSpecialStops = localStorage.getItem('userSpecialStops');
    if (storedSpecialStops) {
        specialStops = JSON.parse(storedSpecialStops);
    } else {
        specialStops = JSON.parse(JSON.stringify(defaultSpecialStops));
        localStorage.setItem('userSpecialStops', JSON.stringify(specialStops));
    }
}
function saveManagedTrainData() { localStorage.setItem('userTrainRoutes', JSON.stringify(trainRoutes)); }
function saveManagedSpecialStopsData() { localStorage.setItem('userSpecialStops', JSON.stringify(specialStops)); }

function getPlantillaSettingsKey(trainId = null) {
    return trainId ? `plantillaSettings_${trainId}` : 'plantillaSettings_generic_default';
}

function saveCurrentPlantillaSettings() {
    const key = getPlantillaSettingsKey(currentTrain); 
    const settings = {
        isPlantillaInverted: isPlantillaInverted,
        isSeatsHorizontallyInverted: isSeatsHorizontallyInverted,
        leftColumnShiftOffset: leftColumnShiftOffset
    };
    localStorage.setItem(key, JSON.stringify(settings));
}

function loadPlantillaSettings(trainId = null) {
    const key = getPlantillaSettingsKey(trainId);
    const saved = localStorage.getItem(key);
    const defaults = { 
        isPlantillaInverted: false,
        isSeatsHorizontallyInverted: false,
        leftColumnShiftOffset: 0
    };
    if (saved) {
        try {
            const parsed = JSON.parse(saved);
            return { 
                isPlantillaInverted: parsed.hasOwnProperty('isPlantillaInverted') ? parsed.isPlantillaInverted : defaults.isPlantillaInverted,
                isSeatsHorizontallyInverted: parsed.hasOwnProperty('isSeatsHorizontallyInverted') ? parsed.isSeatsHorizontallyInverted : defaults.isSeatsHorizontallyInverted,
                leftColumnShiftOffset: parsed.hasOwnProperty('leftColumnShiftOffset') ? parsed.leftColumnShiftOffset : defaults.leftColumnShiftOffset
            };
        } catch (e) {
            console.error(`Error parsing plantilla settings for key ${key}, using defaults:`, e);
            return defaults;
        }
    }
    return defaults;
}

function loadGenericPlantillaSettings(forceDefaults = false) {
    if (forceDefaults) {
        return { 
            isPlantillaInverted: false,
            isSeatsHorizontallyInverted: false,
            leftColumnShiftOffset: 0
        };
    }
    return loadPlantillaSettings(null); 
}


function updateAllPlantillaControlButtonsState() { 
    invertPlantillaBtns.forEach(btn => btn.classList.toggle('active', isPlantillaInverted));
    invertHorizontalBtns.forEach(btn => btn.classList.toggle('active', isSeatsHorizontallyInverted));
}


async function saveDataToLocalStorage() {
    if (!currentTrain) return;
    const maxSeatsValue = document.getElementById('maxSeats').value;
    localStorage.setItem('sire_globalMaxSeats', maxSeatsValue);

    currentServiceData.checked_seats = {};
    currentServiceData.checked_standing = {};
    currentServiceData.standing_fields = {};

    document.querySelectorAll('.seat:not(.standing-seat)').forEach(seat => {
        const seatNumber = seat.dataset.seat;
        const checked = Array.from(seat.querySelectorAll('input[type="checkbox"]:checked')).map(cb => cb.dataset.stop);
        if (checked.length > 0) {
            currentServiceData.checked_seats[seatNumber] = checked;
        }
    });

    document.querySelectorAll('.standing-seat').forEach(seat => {
        const seatNumber = seat.dataset.seat;
        const checked = Array.from(seat.querySelectorAll('input[type="checkbox"]:checked')).map(cb => cb.dataset.stop);
        if (checked.length > 0) {
            currentServiceData.checked_standing[seatNumber] = checked;
        }
        const nearestSeatField = seat.querySelector('.standing-field');
        if (nearestSeatField && nearestSeatField.value) {
            currentServiceData.standing_fields[seatNumber] = nearestSeatField.value;
        }
    });
    
    currentServiceData.enlace_seats = currentServiceData.enlace_seats || [];
    currentServiceData.atencion_seats = currentServiceData.atencion_seats || [];

    currentServiceData.settings = {
        stopsInverted: stopsInverted,
        areSeatsInverted: areSeatsInverted,
        isAutoFoldEnabled: isAutoFoldEnabled,
        maxSeats: maxSeatsValue
    };

    try {
        localStorage.setItem(`sireData_${currentTrain}`, JSON.stringify(currentServiceData));
        saveCurrentPlantillaSettings();
    } catch (e) {
        console.error("Error saving data to localStorage:", e);
        await customAlert("No se pudo guardar el estado.");
    }
}


function loadDataFromLocalStorage(trainId) { 
    const savedDataJSON = localStorage.getItem(`sireData_${trainId}`); 
    const globalMaxSeats = localStorage.getItem('sire_globalMaxSeats');
    
    const plantillaSettings = loadPlantillaSettings(trainId);
    isPlantillaInverted = plantillaSettings.isPlantillaInverted;
    isSeatsHorizontallyInverted = plantillaSettings.isSeatsHorizontallyInverted;
    leftColumnShiftOffset = plantillaSettings.leftColumnShiftOffset;
    updateAllPlantillaControlButtonsState();

    if (!savedDataJSON) {
        currentServiceData = {
            checked_seats: {},
            checked_standing: {},
            standing_fields: {},
            enlace_seats: [],
            atencion_seats: [],
            settings: {}
        };
        stopsInverted = false;
        areSeatsInverted = false;
        isAutoFoldEnabled = true;
        document.getElementById('maxSeats').value = globalMaxSeats || 265;
        updateInvertButtonState();
        if (autoFoldButton) {
            autoFoldButton.classList.add('active');
            autoFoldButton.innerHTML = '⚪ Plegado auto <strong>ON</strong>';
        }
        return false; 
    }
    
    try { 
        currentServiceData = JSON.parse(savedDataJSON);
        
        currentServiceData.enlace_seats = currentServiceData.enlace_seats || [];
        currentServiceData.atencion_seats = currentServiceData.atencion_seats || [];

        stopsInverted = currentServiceData.settings.stopsInverted || false; 
        areSeatsInverted = currentServiceData.settings.areSeatsInverted || false; 
        isAutoFoldEnabled = currentServiceData.settings.hasOwnProperty('isAutoFoldEnabled') ? currentServiceData.settings.isAutoFoldEnabled : true;
        document.getElementById('maxSeats').value = currentServiceData.settings.maxSeats || globalMaxSeats || 265; 
        
        updateInvertButtonState(); 
        if (autoFoldButton) { autoFoldButton.classList.toggle('active', isAutoFoldEnabled); autoFoldButton.innerHTML = isAutoFoldEnabled ? '⚪ Plegado auto <strong>ON</strong>' : '⚫ Plegado auto <strong>OFF</strong>'; } 
        
        createSeats(); 
        createStandingInputs(); 
        populateStopsControls(); 

        for (const seatNumber in currentServiceData.checked_seats) {
            const stops = currentServiceData.checked_seats[seatNumber];
            const seatElement = document.querySelector(`.seat[data-seat="${seatNumber}"]`);
            if (seatElement) {
                stops.forEach(stopName => {
                    const checkbox = seatElement.querySelector(`input[data-stop="${stopName}"]`);
                    if (checkbox) checkbox.checked = true;
                });
            }
        }
        for (const seatNumber in currentServiceData.checked_standing) {
            const stops = currentServiceData.checked_standing[seatNumber];
            const seatElement = document.querySelector(`.standing-seat[data-seat="${seatNumber}"]`);
            if (seatElement) {
                stops.forEach(stopName => {
                    const checkbox = seatElement.querySelector(`input[data-stop="${stopName}"]`);
                    if (checkbox) checkbox.checked = true;
                });
            }
        }
        for (const seatNumber in currentServiceData.standing_fields) {
            const seatElement = document.querySelector(`.standing-seat[data-seat="${seatNumber}"]`);
            if (seatElement) {
                const nearestSeatField = seatElement.querySelector('.standing-field');
                if (nearestSeatField) {
                    nearestSeatField.value = currentServiceData.standing_fields[seatNumber];
                }
            }
        }
        document.querySelectorAll('.seat, .standing-seat').forEach(seat => {
            updateSeatStatus(seat.dataset.seat);
        });
        return true; 
    } catch (e) { 
        console.error("Error loading or parsing intervention data:", e); 
        localStorage.removeItem(`sireData_${trainId}`);
        currentServiceData = {}; // Limpiar en caso de error
        stopsInverted = false;
        areSeatsInverted = false;
        isAutoFoldEnabled = true;
        activeStopFilter = null;
        document.getElementById('maxSeats').value = globalMaxSeats || 265;
        updateInvertButtonState();
        if (autoFoldButton) {
            autoFoldButton.classList.add('active');
            autoFoldButton.innerHTML = '⚪ Plegado auto <strong>ON</strong>';
        }
        return false; 
    } 
}


function renderTrainManagementUI() { 
    const container = gestionTrenesUIContainer; 
    if (!container) { console.error("El contenedor gestionTrenesUIContainer no se encontró."); return; } 
    container.innerHTML = `
        <div class="management-controls">
            <button id="export-gestion-btn" class="sidebar-button" style="background-color: #27ae60;">Exportar</button> 
            <button id="import-gestion-btn" class="sidebar-button" style="background-color: #3498db;">Importar</button> 
            <input type="file" id="import-gestion-file-input" style="display: none;" accept=".json">
        </div>
        <div class="management-section" id="trains-section">
            <h3>Trenes Existentes</h3>
            <div id="train-sort-controls">
                <button id="sort-by-id-btn" class="sort-btn">Ordenar por ID</button>
                <button id="sort-by-name-btn" class="sort-btn">Ordenar por Nombre</button>
                <button id="sort-direction-btn" class="sort-btn">Asc ↑</button>
            </div>
            <div id="train-list-container"></div>
            <button id="add-new-train-btn" class="sidebar-button" style="background-color: #27ae60;">Añadir Nuevo Tren</button>
            <div id="train-edit-form-container" style="display: none;">
                <h4 id="form-title">Añadir Tren</h4>
                <input type="hidden" id="original-train-id">
                <div class="form-group"><label for="train-id-input-form">ID Tren:</label><input type="text" id="train-id-input-form" placeholder="Ej: 101 o MD101"></div>
                <div class="form-group"><label for="train-name-input">Nombre Tren:</label><input type="text" id="train-name-input" placeholder="Ej: 101 DELICIAS – MORA"></div>
                <div class="form-group">
                    <label>Paradas:</label>
                    <div id="train-stops-editor-container"></div>
                    <button id="add-new-stop-btn" class="sidebar-button">Añadir Parada</button>
                </div>
                <div style="display:flex; justify-content: space-around; margin-top:10px;">
                    <button id="save-train-btn" class="sidebar-button" style="background-color: #2980b9;">Guardar Tren</button>
                    <button id="cancel-train-edit-btn" class="sidebar-button" style="background-color: #7f8c8d;">Cancelar</button>
                </div>
            </div>
        </div>
        <div class="management-section" id="special-stops-section">
            <h3>Paradas Especiales</h3>
            <div id="special-stops-container"></div>
            <button id="save-special-stops-btn" class="sidebar-button" style="background-color: #2980b9;">Guardar Paradas Especiales</button>
        </div>
    `; 
    renderTrainList(); 
    renderSpecialStopsForm(); 
    addManagementEventListeners(); 
}
function renderTrainList() { 
    const listContainer = document.getElementById('train-list-container'); 
    if (!listContainer) return;

    let trainIds = Object.keys(trainRoutes);
    trainIds.sort((a, b) => {
        let comparison = 0;
        if (currentSortCriteria === 'id') {
            comparison = a.localeCompare(b, undefined, { numeric: true });
        } else { // 'name'
            comparison = trainRoutes[a].name.localeCompare(trainRoutes[b].name);
        }
        return currentSortDirection === 'asc' ? comparison : -comparison;
    });

    let listHtml = '<ul>'; 
    if (trainIds.length === 0) { 
        listHtml += '<li>No hay trenes configurados.</li>'; 
    } else { 
        for (const trainId of trainIds) { 
            listHtml += `<li>
                <span class="train-name">${trainId} - ${trainRoutes[trainId].name}</span>
                <span class="train-actions">
                    <button class="edit-btn" data-id="${trainId}">Editar</button>
                    <button class="duplicate-invert-btn" data-id="${trainId}">Duplicar-Invertir</button>
                    <button class="delete-btn" data-id="${trainId}">Borrar</button>
                </span>
            </li>`; 
        } 
    } 
    listHtml += '</ul>'; 
    listContainer.innerHTML = listHtml;
    updateSortButtonsUI();
}

function updateSortButtonsUI() {
    const sortByIdBtn = document.getElementById('sort-by-id-btn');
    const sortByNameBtn = document.getElementById('sort-by-name-btn');
    const sortDirectionBtn = document.getElementById('sort-direction-btn');

    if (sortByIdBtn && sortByNameBtn && sortDirectionBtn) {
        sortByIdBtn.classList.toggle('active', currentSortCriteria === 'id');
        sortByNameBtn.classList.toggle('active', currentSortCriteria === 'name');
        sortDirectionBtn.textContent = currentSortDirection === 'asc' ? 'Asc ↑' : 'Desc ↓';
    }
}

function renderSpecialStopsForm() { const container = document.getElementById('special-stops-container'); if (!container) return; const specialStopTypeLabels = { facultativa: "Facultativa", ot: "OT", microbus: "Microbús", autobus: "Autobús", facultativaOt: "Facultativa y OT", facultativaAutobus: "Facultativa y Autobús" }; let formHtml = ''; for (const type in specialStops) { if (specialStops.hasOwnProperty(type)) { const labelText = specialStopTypeLabels[type] || type; const stopsList = Array.isArray(specialStops[type]) ? specialStops[type].join('\n') : ''; formHtml += `<div class="form-group"><label for="special-stop-${type}">${labelText}</label><textarea id="special-stop-${type}">${stopsList}</textarea></div>`; } } container.innerHTML = formHtml; }

function addManagementEventListeners() { 
    const addNewTrainBtn = document.getElementById('add-new-train-btn'); 
    const cancelTrainEditBtn = document.getElementById('cancel-train-edit-btn'); 
    const saveTrainBtn = document.getElementById('save-train-btn'); 
    const trainListContainer = document.getElementById('train-list-container'); 
    const saveSpecialStopsBtn = document.getElementById('save-special-stops-btn'); 
    
    const sortByIdBtn = document.getElementById('sort-by-id-btn');
    const sortByNameBtn = document.getElementById('sort-by-name-btn');
    const sortDirectionBtn = document.getElementById('sort-direction-btn');

    if (sortByIdBtn) {
        sortByIdBtn.addEventListener('click', () => {
            currentSortCriteria = 'id';
            renderTrainList();
        });
    }
    if (sortByNameBtn) {
        sortByNameBtn.addEventListener('click', () => {
            currentSortCriteria = 'name';
            renderTrainList();
        });
    }
    if (sortDirectionBtn) {
        sortDirectionBtn.addEventListener('click', () => {
            currentSortDirection = currentSortDirection === 'asc' ? 'desc' : 'asc';
            renderTrainList();
        });
    }

    if (addNewTrainBtn) addNewTrainBtn.addEventListener('click', () => showTrainForm()); 
    if (cancelTrainEditBtn) cancelTrainEditBtn.addEventListener('click', () => hideTrainForm()); 
    if (saveTrainBtn) {
        saveTrainBtn.addEventListener('click', async () => {
            const originalId = document.getElementById('original-train-id').value;
            const newId = document.getElementById('train-id-input-form').value.trim();
            const name = document.getElementById('train-name-input').value.trim();
            
            const stops = [];
            document.querySelectorAll('.stop-editor-item').forEach(item => {
                const stopName = item.querySelector('input[type="text"]').value.trim();
                const isBold = item.querySelector('.bold-checkbox-container input[type="checkbox"]').checked;
                const isFrequent = item.querySelector('.frequent-checkbox-container input[type="checkbox"]').checked;
                if (stopName) {
                    stops.push({ name: stopName, bold: isBold, frequent: isFrequent });
                }
            });

            if (!newId || !name || stops.length === 0) {
                await customAlert('Por favor, rellene ID, Nombre y al menos una Parada.');
                return;
            }
            if (newId !== originalId && trainRoutes[newId]) {
                await customAlert(`El ID '${newId}' ya existe.`);
                return;
            }
            if (originalId && newId !== originalId) {
                delete trainRoutes[originalId];
            }
            trainRoutes[newId] = { name: name, stops: stops };
            saveManagedTrainData();
            renderTrainList();
            hideTrainForm();
            populateTrainSelector();
            await customAlert('Tren guardado.');
        });
    } 
    if (trainListContainer) { 
        trainListContainer.addEventListener('click', async (e) => { 
            const target = e.target; 
            const trainId = target.dataset.id; 
            if (!trainId) return; 
            if (target.classList.contains('edit-btn')) { 
                showTrainForm({ isEditing: true, id: trainId, name: trainRoutes[trainId].name, stops: trainRoutes[trainId].stops }); 
            } else if (target.classList.contains('duplicate-invert-btn')) {
                const originalTrain = trainRoutes[trainId];
                if (!originalTrain) return;
                const invertedStops = [...originalTrain.stops].reverse();
                showTrainForm({
                    isEditing: false,
                    id: '',
                    name: `${originalTrain.name} (Invertido)`,
                    stops: invertedStops
                });
            } else if (target.classList.contains('delete-btn')) { 
                if (await customConfirm(`¿Eliminar tren '${trainRoutes[trainId].name}'?`)) { 
                    delete trainRoutes[trainId]; 
                    localStorage.removeItem(`sireData_${trainId}`); 
                    localStorage.removeItem(getPlantillaSettingsKey(trainId)); 
                    saveManagedTrainData(); 
                    renderTrainList(); 
                    if (currentTrain === trainId) { 
                        currentTrain = ""; 
                        if (trainIdSelect) trainIdSelect.value = ""; 
                        localStorage.setItem('lastSelectedTrain', ''); 
                        clearAllContent(); 
                    } 
                    populateTrainSelector();
                    await customAlert('Tren eliminado.'); 
                } 
            } 
        }); 
    } 
    if (saveSpecialStopsBtn) {
        saveSpecialStopsBtn.addEventListener('click', async () => {
            for (const type in specialStops) {
                if (specialStops.hasOwnProperty(type)) {
                    const textarea = document.getElementById(`special-stop-${type}`);
                    if (textarea) {
                        specialStops[type] = textarea.value.trim().split('\n').map(s => s.trim()).filter(s => s !== "");
                    }
                }
            }
            saveManagedSpecialStopsData();
            if (currentTrain) {
                createSeats();
                createStandingInputs();
                populateStopsControls();
                updateAllTotals();
            }
            await customAlert('Paradas especiales guardadas.');
        });
    } 
    
    const exportGestionBtn = document.getElementById('export-gestion-btn'); 
    const importGestionBtn = document.getElementById('import-gestion-btn'); 
    const importGestionFileInput = document.getElementById('import-gestion-file-input'); 
    
    if (exportGestionBtn) {
        exportGestionBtn.removeEventListener('click', exportGestionData); 
        exportGestionBtn.addEventListener('click', exportGestionData);
    }
    if (importGestionBtn && importGestionFileInput) {
        importGestionBtn.removeEventListener('click', () => importGestionFileInput.click()); 
        importGestionBtn.addEventListener('click', () => importGestionFileInput.click());
        
        importGestionFileInput.removeEventListener('change', handleImportGestionFile); 
        importGestionFileInput.addEventListener('change', handleImportGestionFile);
    } 
}

function handleImportGestionFile(event) {
    if (event.target.files.length > 0) {
        importGestionData(event.target.files[0]);
        event.target.value = ''; 
    }
}

function showTrainForm(prefillData = null) {
    const container = document.getElementById('train-edit-form-container');
    const formTitle = document.getElementById('form-title');
    const originalIdInput = document.getElementById('original-train-id');
    const idInput = document.getElementById('train-id-input-form');
    const nameInput = document.getElementById('train-name-input');
    
    if (!container || !formTitle || !originalIdInput || !idInput || !nameInput) return;

    if (prefillData) {
        formTitle.textContent = prefillData.isEditing ? 'Editar Tren' : 'Añadir Tren (Duplicado)';
        originalIdInput.value = prefillData.isEditing ? prefillData.id : '';
        idInput.value = prefillData.isEditing ? prefillData.id : '';
        idInput.placeholder = prefillData.isEditing ? "Ej: 101" : "Introduzca un NUEVO ID";
        nameInput.value = prefillData.name || '';
        renderStopsEditor(prefillData.stops || []);
    } else {
        formTitle.textContent = 'Añadir Tren';
        originalIdInput.value = '';
        idInput.value = '';
        idInput.placeholder = "Ej: 101";
        nameInput.value = '';
        renderStopsEditor([]);
    }
    container.style.display = 'block';
    container.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

function renderStopsEditor(stops) {
    const container = document.getElementById('train-stops-editor-container');
    if (!container) return;
    container.innerHTML = '';

    stops.forEach((stop, index) => {
        const stopDiv = document.createElement('div');
        stopDiv.className = 'stop-editor-item';
        stopDiv.innerHTML = `
            <input type="text" value="${stop.name}" placeholder="Nombre de la parada">
            <label class="bold-checkbox-container" title="Negrita">
                <input type="checkbox" ${stop.bold ? 'checked' : ''}>
                <strong>B</strong>
            </label>
            <label class="frequent-checkbox-container" title="Frecuente">
                <input type="checkbox" ${stop.frequent ? 'checked' : ''}>
                <strong>F</strong>
            </label>
            <button class="remove-stop-btn" data-index="${index}">-</button>
        `;
        container.appendChild(stopDiv);
    });

    container.querySelectorAll('.remove-stop-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            e.target.closest('.stop-editor-item').remove();
        });
    });
    
    const addNewStopBtn = document.getElementById('add-new-stop-btn');
    if (addNewStopBtn) {
        const newBtn = addNewStopBtn.cloneNode(true);
        addNewStopBtn.parentNode.replaceChild(newBtn, addNewStopBtn);
        newBtn.addEventListener('click', (e) => {
            e.preventDefault();
            const newStop = { name: '', bold: false, frequent: false };
            renderStopsEditor([...getCurrentStopsFromEditor(), newStop]);
        });
    }
}

function getCurrentStopsFromEditor() {
    const stops = [];
    document.querySelectorAll('.stop-editor-item').forEach(item => {
        const name = item.querySelector('input[type="text"]').value.trim();
        const bold = item.querySelector('.bold-checkbox-container input[type="checkbox"]').checked;
        const frequent = item.querySelector('.frequent-checkbox-container input[type="checkbox"]').checked;
        if (name) {
            stops.push({ name, bold, frequent });
        }
    });
    return stops;
}

function hideTrainForm() { const container = document.getElementById('train-edit-form-container'); if (container) container.style.display = 'none'; }

async function exportGestionData() {
    console.log("Iniciando exportación de datos de gestión...");
    try {
        const dataToExport = {
            trainRoutes: trainRoutes,
            specialStops: specialStops
        };
        if (!dataToExport.trainRoutes || Object.keys(dataToExport.trainRoutes).length === 0) {
            console.warn("No hay rutas de tren para exportar.");
            await customAlert("No hay configuración de trenes para exportar. Añada trenes desde la sección de Gestión.");
            return;
        }
        const jsonData = JSON.stringify(dataToExport, null, 2);
        const blob = new Blob([jsonData], { type: 'application/json;charset=utf-8;' });
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-').replace('T', '_').slice(0, 19).replace(/-/g, '').replace(/_/g, '').replace(/:/g, ''); 
        const fileName = `sire_config_trenes_${timestamp}.json`;

        if (navigator.msSaveBlob) { 
            navigator.msSaveBlob(blob, fileName);
        } else {
            const link = document.createElement('a');
            if (link.download !== undefined) {
                const url = URL.createObjectURL(blob);
                link.setAttribute('href', url);
                link.setAttribute('download', fileName);
                link.style.visibility = 'hidden';
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                URL.revokeObjectURL(url);
            } else {
                await customAlert("La descarga directa no es soportada por tu navegador.");
            }
        }
        console.log("Datos de gestión exportados con éxito como:", fileName);
        await customAlert('Configuración de trenes exportada.');
    } catch (error) {
        console.error("Error al exportar configuración de trenes:", error);
        await customAlert('Error al exportar configuración. Revisa la consola.');
    }
}
function importGestionData(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async function(event) {
        try {
            const importedData = JSON.parse(event.target.result);
            if (importedData && typeof importedData.trainRoutes === 'object' && importedData.trainRoutes !== null && typeof importedData.specialStops === 'object' && importedData.specialStops !== null) {
                if (await customConfirm("Esto reemplazará TODA la configuración actual de trenes. ¿Continuar?")) {
                    trainRoutes = importedData.trainRoutes;
                    specialStops = importedData.specialStops;
                    saveManagedTrainData();
                    saveManagedSpecialStopsData();
                    renderTrainManagementUI();
                    populateTrainSelector();
                    loadTrainDataFromStorage();
                    if (currentTrain && !trainRoutes[currentTrain]) {
                        currentTrain = "";
                        if (trainIdSelect) trainIdSelect.value = "";
                        localStorage.setItem('lastSelectedTrain', '');
                        clearAllContent();
                    }
                    await customAlert('Configuración de trenes importada.');
                }
            } else {
                await customAlert('Archivo no tiene formato esperado.');
            }
        } catch (error) {
            console.error("Error importando config:", error);
            await customAlert('Error al importar archivo.');
        }
    };
    reader.onerror = async function() {
        await customAlert('Error al leer archivo.');
    };
    reader.readAsText(file);
}

function toggleSidebar() { const hamburgerIcon = hamburgerMenu.querySelector('.hamburger-icon'); sidebar.classList.toggle('active'); sidebarOverlay.classList.toggle('active'); if (hamburgerIcon) hamburgerIcon.classList.toggle('active'); }
function closeSidebar() { const hamburgerIcon = hamburgerMenu.querySelector('.hamburger-icon'); sidebar.classList.remove('active'); sidebarOverlay.classList.remove('active'); if (hamburgerIcon) hamburgerIcon.classList.remove('active'); }
if (hamburgerMenu) hamburgerMenu.addEventListener('click', toggleSidebar);
if (sidebarOverlay) sidebarOverlay.addEventListener('click', closeSidebar);

function switchToView(viewName) {
    mainSection.style.display = 'none';
    plantillasSection.style.display = 'none';
    if (gestionTrenesSection) gestionTrenesSection.style.display = 'none';
    if (desktopSection) desktopSection.style.display = 'none';
    if (interventionFooter) interventionFooter.style.display = 'none';

    document.body.classList.remove('fast-mode-active');

    const viewButtons = [sidebarIntervencionButton, sidebarPlantillasButton, sidebarGestionTrenesButton];
    viewButtons.forEach(btn => { if (btn) btn.classList.remove('active-view-button'); });

    const templateTotalsContainer = document.getElementById('templateTotalsContainer');
    
    // --- INICIO: LÓGICA MODIFICADA PARA PADDING DEL BODY ---
    // Por defecto, quitamos el padding del body
    document.body.style.paddingBottom = '0';
    const scrollContent = document.getElementById('intervention-scroll-content');

    if (viewName === 'intervencion') {
        mainSection.style.display = 'flex';
        if (sidebarIntervencionButton) sidebarIntervencionButton.classList.add('active-view-button');
        if (templateTotalsContainer) templateTotalsContainer.style.display = 'none';
        if (interventionFooter) interventionFooter.style.display = 'flex';
        
        const interventionScrollContent = document.getElementById('intervention-scroll-content');
        if (interventionScrollContent && standingSection) {
            interventionScrollContent.appendChild(standingSection);
        }
        if (standingSection) standingSection.style.display = 'block';
        
        let footerHeight = interventionFooter.offsetHeight;
        if (scrollContent) scrollContent.style.paddingBottom = `${footerHeight + 10}px`;

        updateAllTotals(); 
        toggleInterventionModeView();

    } else if (viewName === 'plantillas') {
        plantillasSection.style.display = 'block';
        if (sidebarPlantillasButton) sidebarPlantillasButton.classList.add('active-view-button');
        
        const plantillaContentScrollable = document.getElementById('plantillaContentScrollable');
        if (plantillaContentScrollable && standingSection) {
            plantillaContentScrollable.appendChild(standingSection);
        }
        if (standingSection) standingSection.style.display = 'block';

        if (!lastActivePlantilla && currentTrain) lastActivePlantilla = "generic";
        
        const settings = currentTrain ? loadPlantillaSettings(currentTrain) : loadGenericPlantillaSettings();
        isPlantillaInverted = settings.isPlantillaInverted;
        isSeatsHorizontallyInverted = settings.isSeatsHorizontallyInverted;
        leftColumnShiftOffset = settings.leftColumnShiftOffset;
        updateAllPlantillaControlButtonsState();

        if (currentTrain) regenerateActiveTemplate(); 
        if (templateTotalsContainer) templateTotalsContainer.style.display = 'block'; 
        updateAllTotals(); 

        if (window.lastClickedSeat) { 
            setTimeout(() => forceScrollToSeat(window.lastClickedSeat, 250), 200);
        }

    } else if (viewName === 'gestion') {
        if (gestionTrenesSection) gestionTrenesSection.style.display = 'block';
        if (sidebarGestionTrenesButton) sidebarGestionTrenesButton.classList.add('active-view-button');
        if (standingSection) standingSection.style.display = 'none';
        
        renderTrainManagementUI(); 
        if (templateTotalsContainer) templateTotalsContainer.style.display = 'none';

    } else if (viewName === 'desktop') {
        if (desktopSection) desktopSection.style.display = 'flex';
        if (standingSection) standingSection.style.display = 'none';
        viewButtons.forEach(btn => { if (btn) btn.classList.remove('active-view-button'); });
    }
}

function forceScrollToSeat(seatNumber, delay = 250) { if (!seatNumber) return; const findAndScroll = (attempts = 0) => { if (attempts > 10) { window.lastClickedSeat = null; return; } const targetSeat = document.querySelector(`#plantillasSection .trd-seat[data-seat="${seatNumber}"], #fastModeSection .trd-seat[data-seat="${seatNumber}"]`); if (targetSeat) { const rect = targetSeat.getBoundingClientRect(); const targetY = window.pageYOffset + rect.top - (window.innerHeight / 2) + (rect.height / 2); window.scrollTo({top: targetY, behavior: 'smooth'}); setTimeout(() => { targetSeat.style.transition = 'all 0.3s ease'; targetSeat.style.backgroundColor = '#ffeb3b'; targetSeat.style.transform = 'scale(1.1)'; setTimeout(() => { targetSeat.style.backgroundColor = ''; targetSeat.style.transform = ''; window.lastClickedSeat = null; }, 1500); }, 300); } else { setTimeout(() => findAndScroll(attempts + 1), 100); } }; setTimeout(findAndScroll, delay); }
function createBackToTemplateButton(seatElement, seatNumber) {
    if (seatElement.querySelector('.back-to-plantilla')) return;
    const stopsDiv = seatElement.querySelector('.stops');
    if (!stopsDiv) return;

    const returnButton = document.createElement('button');
    returnButton.className = 'back-to-plantilla sidebar-button';
    returnButton.textContent = 'Volver a Plantilla';
    returnButton.style.cssText = 'margin: 10px auto; width: 80%; display: block; background-color: #3498db; color: white;';

    returnButton.addEventListener('click', function() {
        window.lastClickedSeat = seatNumber;
        switchToView('plantillas');
    });
    
    const buttonContainer = document.createElement('div');
    buttonContainer.style.textAlign = 'center';
    buttonContainer.appendChild(returnButton);
    
    seatElement.insertBefore(buttonContainer, stopsDiv);
}

function setupTemplateSeatClickHandlers() {
    if (!plantillaContent) return;
    const templateSeats = plantillaContent.querySelectorAll('.trd-seat');
    
    templateSeats.forEach(seat => {
        const newSeat = seat.cloneNode(true); 
        if (seat.parentNode) seat.parentNode.replaceChild(newSeat, seat);
        
        if (newSeat.classList.contains('trd-empty') || newSeat.textContent === 'SN' || !newSeat.dataset.seat) return;
        
        const seatNumber = parseInt(newSeat.dataset.seat);
        if (isNaN(seatNumber)) return;

        const handlePress = (e) => {
            plantillaWasLongPress = false;
            plantillaLongPressTimer = setTimeout(() => {
                plantillaWasLongPress = true;
                e.preventDefault();
                if (navigator.vibrate) navigator.vibrate(50);
                
                if (!isPlantillaMultiSelectActive) {
                    isPlantillaMultiSelectActive = true;
                    plantillaSelectedSeats.add(seatNumber);
                    newSeat.classList.add('plantilla-selected');
                    createPlantillaFAB();
                }
            }, 400);
        };

        const handleRelease = () => clearTimeout(plantillaLongPressTimer);

        const handleClick = (e) => {
            if (plantillaWasLongPress) {
                e.preventDefault();
                return;
            }
            if (isPlantillaMultiSelectActive) {
                e.preventDefault();
                toggleSeatInPlantillaSelect(seatNumber, newSeat);
            } else {
                e.preventDefault();
                openPlantillaActionModal([seatNumber]);
            }
        };

        newSeat.addEventListener('mousedown', handlePress);
        newSeat.addEventListener('touchstart', handlePress, { passive: false });
        newSeat.addEventListener('mouseup', handleRelease);
        newSeat.addEventListener('mouseleave', handleRelease);
        newSeat.addEventListener('touchend', handleRelease);
        newSeat.addEventListener('touchmove', handleRelease); 
        newSeat.addEventListener('click', handleClick);
    });
}
function regenerateActiveTemplate() { 
    if (lastActivePlantilla === "generic") { 
        generateGenericLayout(plantillaContent); 
    } 
    return true; 
}

function getStopClass(stopName) {
    if (!specialStops || typeof specialStops !== 'object' || !stopName) return '';
    if (specialStops.facultativaAutobus && specialStops.facultativaAutobus.includes(stopName)) return 'facultativa-autobus';
    if (specialStops.facultativaOt && specialStops.facultativaOt.includes(stopName)) return 'facultativa-ot';
    if (specialStops.facultativa && specialStops.facultativa.includes(stopName)) return 'facultativa';
    if (specialStops.ot && specialStops.ot.includes(stopName)) return 'ot';
    if (specialStops.microbus && specialStops.microbus.includes(stopName)) return 'microbus';
    if (specialStops.autobus && specialStops.autobus.includes(stopName)) return 'autobus';
    return '';
}
function updateAllTemplateSeats(seatNumber, isAnyChecked, specialClass) { 
    if (!seatNumber) return; 
    const seatsInTemplates = document.querySelectorAll(`.trd-seat[data-seat="${seatNumber}"]`);
    seatsInTemplates.forEach(seatInTemplate => {
        if (seatInTemplate) { 
            seatInTemplate.classList.remove('occupied', 'facultativa', 'ot', 'facultativa-ot', 'microbus', 'autobus', 'facultativa-autobus'); 
            if (isAnyChecked) { 
                seatInTemplate.classList.add(specialClass || 'occupied'); 
            } 
        }
    });
}

function toggleSeatExtraState(seatNumber, stateType, seatsSet = null) {
    if (!currentServiceData) return;
    const seatNum = parseInt(seatNumber);

    const seatsToUpdate = seatsSet ? [...seatsSet] :
                          isMultiSelectModeActive && selectedSeats.has(seatNum) ? [...selectedSeats] : 
                          [seatNum];

    seatsToUpdate.forEach(sNum => {
        const stateArray = stateType === 'enlace' ? currentServiceData.enlace_seats : currentServiceData.atencion_seats;
        const otherStateArray = stateType === 'enlace' ? currentServiceData.atencion_seats : currentServiceData.enlace_seats;

        if (!stateArray || !otherStateArray) return;

        // Quitar del otro estado si existe
        const otherIndex = otherStateArray.indexOf(sNum);
        if(otherIndex > -1) {
            otherStateArray.splice(otherIndex, 1);
        }

        const index = stateArray.indexOf(sNum);
        if (index > -1) {
            stateArray.splice(index, 1);
        } else {
            stateArray.push(sNum);
        }
        updateSeatStatus(sNum);
    });
    
    if (!seatsSet && isMultiSelectModeActive) exitMultiSelectMode();
    
    if (seatsSet && document.getElementById('plantillaActionModal').style.display === 'flex') {
         renderPlantillaModalContent([...seatsSet]);
    }
    
    saveDataToLocalStorage();
}

function updateSeatStatus(seatNumber) {
    const isStandingSeat = seatNumber >= 301 && seatNumber <= 315;
    const seatElement = document.querySelector(isStandingSeat ? `.standing-seat[data-seat="${seatNumber}"]` : `.seat[data-seat="${seatNumber}"]`);
    if (!seatElement) return;
    const seatNumberElement = seatElement.querySelector(isStandingSeat ? '.standing-number' : '.seat-number');
    if (!seatNumberElement) return;

    const classPriorities = ['facultativa-autobus', 'facultativa-ot', 'facultativa', 'ot', 'microbus', 'autobus'];
    const stopTypeToClass = { facultativaAutobus: 'facultativa-autobus', facultativaOt: 'facultativa-ot', facultativa: 'facultativa', ot: 'ot', microbus: 'microbus', autobus: 'autobus' };
    
    let isAnyChecked = false;
    let specialClass = null;
    const checkboxes = seatElement.querySelectorAll('input[type="checkbox"]:checked');

    if (checkboxes.length > 0) {
        isAnyChecked = true;
        for (const priority of classPriorities) {
            for (const checkbox of checkboxes) {
                const stopName = checkbox.dataset.stop;
                for (const [stopType, className] of Object.entries(stopTypeToClass)) {
                    if (className === priority && specialStops[stopType] && specialStops[stopType].includes(stopName)) {
                        specialClass = className;
                        break;
                    }
                }
                if (specialClass) break;
            }
            if (specialClass) break;
        }
    }

    const seatNum = parseInt(seatNumber);
    const hasEnlace = currentServiceData.enlace_seats && currentServiceData.enlace_seats.includes(seatNum);
    const hasAtencion = currentServiceData.atencion_seats && currentServiceData.atencion_seats.includes(seatNum);
    
    const enlaceBtn = seatElement.querySelector('.enlace-btn');
    const atencionBtn = seatElement.querySelector('.atencion-btn');
    if (enlaceBtn) enlaceBtn.classList.toggle('active', hasEnlace);
    if (atencionBtn) atencionBtn.classList.toggle('active', hasAtencion);
    
    requestAnimationFrame(() => {
        const classesToRemove = ['occupied', ...classPriorities];
        seatNumberElement.classList.remove(...classesToRemove);

        if (isAnyChecked) {
            seatNumberElement.classList.add(specialClass || 'occupied');
        }

        let indicatorsContainer = seatNumberElement.querySelector('.seat-indicators');
        if (hasEnlace || hasAtencion) {
            if (!indicatorsContainer) {
                indicatorsContainer = document.createElement('div');
                indicatorsContainer.className = 'seat-indicators';
                seatNumberElement.appendChild(indicatorsContainer);
            }
            indicatorsContainer.innerHTML = '';
            if (hasEnlace) indicatorsContainer.innerHTML += '<span>🔗</span>';
            if (hasAtencion) indicatorsContainer.innerHTML += '<span>⚠️</span>';
        } else if (indicatorsContainer) {
            indicatorsContainer.remove();
        }

        const templateSeats = document.querySelectorAll(`.trd-seat[data-seat="${seatNumber}"]`);
        templateSeats.forEach(ts => {
            ts.classList.remove('enlace-marker', 'atencion-marker');
            if (hasAtencion) {
                ts.classList.add('atencion-marker');
            } else if (hasEnlace) {
                ts.classList.add('enlace-marker');
            }
        });

        if (currentTrain) {
            saveDataToLocalStorage();
            updateAllTemplateSeats(seatNumber, isAnyChecked, specialClass);
            updateAllTotals();
        }
    });
}
function cleanHTMLTags(text) { if (typeof text !== 'string') return text; return text.replace(/<\/?[^>]+(>|$)/g, ""); }

// --- INICIO: NUEVA FUNCIÓN UNIFICADA PARA CREAR CABECERA DE TOTALES ---
function createTotalsHeaderFragment(totals, enlaceCount) {
    const fragment = document.createDocumentFragment();
    let grandTotalPassengers = 0;
    Object.values(totals).forEach(count => grandTotalPassengers += count);

    // 1. Creamos el elemento para el Total de Viajeros
    const totalViajerosElem = document.createElement('p');
    totalViajerosElem.innerHTML = `<strong>Total de viajeros: ${grandTotalPassengers}</strong>`;
    totalViajerosElem.style.cssText = "text-align: center; font-size: 18px; font-weight: bold; margin: 10px 0 5px 0; color: #333;";

    // 2. Creamos el elemento para el Total de Enlaces
    const totalEnlacesElem = document.createElement('p');
    totalEnlacesElem.innerHTML = `<strong>Total de enlaces: ${enlaceCount}</strong>`;
    totalEnlacesElem.style.cssText = "text-align: center; font-size: 18px; font-weight: bold; margin: 5px 0 15px 0; color: #333; border-bottom: 2px solid #ccc; padding-bottom: 10px;";

    // 3. Los añadimos al fragmento en el orden correcto
    fragment.appendChild(totalViajerosElem);
    fragment.appendChild(totalEnlacesElem);
    
    return fragment;
}
// --- FIN: NUEVA FUNCIÓN ---

function buildTotalsFragment(totals, stopObjects) {
    const fragment = document.createDocumentFragment();
    // Esta función ahora solo crea la lista detallada por parada.
    // El título general se crea en 'createTotalsHeaderFragment'.

    stopObjects.forEach(stopObj => {
        const stopName = stopObj.name;
        const passengerCount = totals[stopName] || 0;
        const totalItem = document.createElement('div');
        totalItem.className = 'total-item';
        
        const stopNameDiv = document.createElement('div');
        stopNameDiv.textContent = stopName;
        if (stopObj.bold) {
            stopNameDiv.style.fontWeight = 'bold';
        }

        const stopTotalDiv = document.createElement('div');
        stopTotalDiv.textContent = passengerCount;
        stopTotalDiv.style.fontWeight = 'bold';
        
        const specialClass = getStopClass(stopName);
        if (specialClass && passengerCount > 0) {
            totalItem.classList.add(specialClass);
            totalItem.style.color = 'white';
            stopNameDiv.style.color = 'white';
            stopTotalDiv.style.color = 'white';
        } else if (passengerCount > 0) {
            totalItem.style.backgroundColor = 'black';
            totalItem.style.color = 'white';
            stopNameDiv.style.color = 'white';
            stopTotalDiv.style.color = 'white';
        }
        totalItem.appendChild(stopNameDiv);
        totalItem.appendChild(stopTotalDiv);
        fragment.appendChild(totalItem);
    });
    return fragment;
}


function updateAllTotals() {
    if (!currentTrain || !trainRoutes[currentTrain]) {
        if (totalContainer) totalContainer.innerHTML = '';
        if (fastModeTotalContainer) fastModeTotalContainer.innerHTML = '';
        const templateTotals = document.getElementById('templateTotalsContainer');
        if (templateTotals) templateTotals.innerHTML = '';
        return;
    }
    const stopObjects = stopsInverted ? [...trainRoutes[currentTrain].stops].reverse() : trainRoutes[currentTrain].stops;
    const totals = {};
    stopObjects.forEach(stopObj => { totals[stopObj.name] = 0; });

    document.querySelectorAll('.seat input[type="checkbox"]:checked, .standing-seat input[type="checkbox"]:checked').forEach(checkbox => {
        const stopName = checkbox.dataset.stop;
        if (totals.hasOwnProperty(stopName)) totals[stopName]++;
    });
    
    // --- INICIO: LÓGICA CENTRALIZADA ---
    const totalEnlaces = currentServiceData.enlace_seats ? currentServiceData.enlace_seats.length : 0;
    const totalsHeaderFragment = createTotalsHeaderFragment(totals, totalEnlaces);
    const stopListFragment = buildTotalsFragment(totals, stopObjects);
    // --- FIN: LÓGICA CENTRALIZADA ---

    // Aplicar a Modo Normal
    if (totalContainer && mainSection.style.display === 'flex' && currentInterventionMode === 'normal') {
        requestAnimationFrame(() => { 
            totalContainer.innerHTML = ''; 
            totalContainer.appendChild(totalsHeaderFragment.cloneNode(true));
            totalContainer.appendChild(stopListFragment.cloneNode(true)); 
        });
    } else if (totalContainer) { 
        totalContainer.innerHTML = '';
    }
    
    // Aplicar a Modo Rápido
    if (fastModeTotalContainer && mainSection.style.display === 'flex' && currentInterventionMode === 'fast') {
        requestAnimationFrame(() => { 
            fastModeTotalContainer.innerHTML = ''; 
            fastModeTotalContainer.appendChild(totalsHeaderFragment.cloneNode(true));
            fastModeTotalContainer.appendChild(stopListFragment.cloneNode(true)); 
        });
    } else if (fastModeTotalContainer) { 
        fastModeTotalContainer.innerHTML = '';
    }

    // Aplicar a Vista de Plantilla
    let templateTotalsContainer = document.getElementById('templateTotalsContainer');
    const plantillaContentScrollable = document.getElementById('plantillaContentScrollable');

    if (plantillasSection.style.display === 'block') {
        if (!templateTotalsContainer && plantillaContentScrollable) { 
            templateTotalsContainer = document.createElement('div');
            templateTotalsContainer.id = 'templateTotalsContainer';
            templateTotalsContainer.className = 'total-container';
            plantillaContentScrollable.appendChild(templateTotalsContainer); 
        }
        if (templateTotalsContainer) {
            requestAnimationFrame(() => { 
                templateTotalsContainer.innerHTML = ''; 
                templateTotalsContainer.appendChild(totalsHeaderFragment.cloneNode(true));
                templateTotalsContainer.appendChild(stopListFragment.cloneNode(true)); 
                templateTotalsContainer.style.display = 'block'; 
            });
        }
    } else if (templateTotalsContainer) { 
        templateTotalsContainer.innerHTML = ''; 
        templateTotalsContainer.style.display = 'none';
    }
}

function styleButton(button, isRegresar = false) { button.style.width = '50%'; button.style.display = 'block'; button.style.marginLeft = 'auto'; button.style.marginRight = 'auto'; if (isRegresar) { button.style.backgroundColor = '#4287f5'; button.style.marginTop = '10px'; button.style.marginBottom = '10px'; button.style.padding = '10px'; } else { button.style.backgroundColor = '#ff8a80'; button.style.padding = '5px 10px'; } button.style.color = 'white'; button.style.border = 'none'; button.style.borderRadius = '5px'; button.style.fontWeight = 'bold'; button.style.cursor = 'pointer'; }

if (loadTrainButton) {
    loadTrainButton.addEventListener('click', async function() {
        if (isMultiSelectModeActive) exitMultiSelectMode();
        const trainId = trainIdSelect.value;
        if (!trainId) {
            await customAlert("Por favor, seleccione un tren.");
            return;
        }

        if (trainRoutes[trainId]) {
            currentTrain = trainId;
            localStorage.setItem('lastSelectedTrain', currentTrain);
            activeStopFilter = null;

            const trainNameDisplay = document.getElementById('train-name-display');
            const loadedTrainNameSpan = document.getElementById('loadedTrainName');
            if (trainNameDisplay && loadedTrainNameSpan) {
                loadedTrainNameSpan.textContent = trainRoutes[trainId].name;
                trainNameDisplay.style.display = 'block';
            }

            const interventionDataLoaded = loadDataFromLocalStorage(currentTrain); 
            if (!interventionDataLoaded) {
                createSeats(); 
                createStandingInputs(); 
                populateStopsControls();
            }
            updateAllTotals(); 

            if (currentInterventionMode === 'fast') {
                renderFastModeUI();
            }

            if (plantillasSection.style.display === 'block') {
                if (!lastActivePlantilla) lastActivePlantilla = "generic";
                regenerateActiveTemplate();
            }
            
            await customAlert(`Tren ${trainRoutes[currentTrain].name} cargado.`);
            
            setTimeout(() => {
                requestFullscreen();
                appHasEnteredFullscreen = true; 
            }, 100); 

            closeSidebar();
            switchToView('intervencion'); // Cambiar a intervención después de cargar

        } else {
            await customAlert(`El tren con ID "${trainId}" no se encuentra. Añádalo en la sección de "Gestión".`);
            currentTrain = "";
            currentServiceData = {};
            clearAllContent();
        }
    });
}


function createPaginatedStopsUI(seatNumber, stopObjects, targetSeatsSet = null) {
    const stopsDiv = document.createElement('div');
    stopsDiv.className = 'stops';
    stopsDiv.style.display = isSeatsExpanded ? 'block' : 'none';

    const seatsToActOn = targetSeatsSet ? targetSeatsSet : new Set([parseInt(seatNumber)]);

    const extraControlsContainer = document.createElement('div');
    extraControlsContainer.className = 'seat-extra-controls';

    const enlaceBtn = document.createElement('button');
    enlaceBtn.className = 'extra-btn enlace-btn';
    enlaceBtn.textContent = '🔗 Enlace';
    
    const atencionBtn = document.createElement('button');
    atencionBtn.className = 'extra-btn atencion-btn';
    atencionBtn.textContent = '⚠️ Atención';

    enlaceBtn.onclick = () => {
        toggleSeatExtraState(seatNumber, 'enlace', seatsToActOn);
        if (targetSeatsSet) {
             renderPlantillaModalContent([...seatsToActOn]);
        }
    };
     atencionBtn.onclick = () => {
        toggleSeatExtraState(seatNumber, 'atencion', seatsToActOn);
        if (targetSeatsSet) {
            renderPlantillaModalContent([...seatsToActOn]);
        }
    };
    
    const representativeSeat = parseInt([...seatsToActOn][0]);
    if(currentServiceData.enlace_seats.includes(representativeSeat)) enlaceBtn.classList.add('active');
    if(currentServiceData.atencion_seats.includes(representativeSeat)) atencionBtn.classList.add('active');


    extraControlsContainer.appendChild(enlaceBtn);
    extraControlsContainer.appendChild(atencionBtn);
    
    stopsDiv.appendChild(extraControlsContainer);

    // --- INICIO: Lógica para calcular paradas por columna dinámicamente ---
    const availableHeight = window.innerHeight * 0.8; // Usamos el 80% de la altura de la pantalla
    const modalPaddingAndHeaderHeight = 220; // Altura estimada de los elementos que no son paradas (título, botones extra, padding, etc.)
    const stopEntryHeight = 35; // Altura estimada de cada entrada de parada (checkbox + label + margen)
    const contentHeightForStops = availableHeight - modalPaddingAndHeaderHeight;
    
    // Calculamos cuántas paradas caben y nos aseguramos de que como mínimo sean 5
    const stopsPerColumn = Math.max(5, Math.floor(contentHeightForStops / stopEntryHeight));
    // --- FIN: Lógica dinámica ---

    const columnsPerPage = 2;
    const maxStopsPerPage = stopsPerColumn * columnsPerPage;
    const totalPages = Math.ceil(stopObjects.length / maxStopsPerPage);

    if (totalPages > 1) {
        const pageContainer = document.createElement('div');
        pageContainer.className = 'stops-pages-container';

        const pagesSlider = document.createElement('div');
        pagesSlider.className = 'stops-pages-slider';
        pagesSlider.style.width = `${totalPages * 100}%`;
        pagesSlider.dataset.currentPage = '0';

        for (let pageIndex = 0; pageIndex < totalPages; pageIndex++) {
            const pageDiv = document.createElement('div');
            pageDiv.className = 'stops-page';
            pageDiv.style.width = `${100 / totalPages}%`;
            const pageStartIndex = pageIndex * maxStopsPerPage;
            const pageStops = stopObjects.slice(pageStartIndex, pageStartIndex + maxStopsPerPage);

            for (let colIndex = 0; colIndex < columnsPerPage; colIndex++) {
                const columnDiv = document.createElement('div');
                columnDiv.className = 'stops-column';
                const colStartIndex = colIndex * stopsPerColumn;
                const colStops = pageStops.slice(colStartIndex, colStartIndex + stopsPerColumn);
                if (colStops.length === 0) continue;
                colStops.forEach(stopObj => columnDiv.appendChild(createStopCheckbox(seatNumber, stopObj, targetSeatsSet)));
                pageDiv.appendChild(columnDiv);
            }
            pagesSlider.appendChild(pageDiv);
        }
        pageContainer.appendChild(pagesSlider);

        const paginationDots = document.createElement('div');
        paginationDots.className = 'pagination-dots';
        for (let i = 0; i < totalPages; i++) {
            const dot = document.createElement('div');
            dot.className = 'pagination-dot';
            dot.dataset.page = i;
            if (i === 0) dot.classList.add('active');
            dot.addEventListener('click', () => goToPage(i));
            paginationDots.appendChild(dot);
        }
        pageContainer.appendChild(paginationDots);

        const goToPage = (pageIndex) => {
            if (pageIndex < 0 || pageIndex >= totalPages) return;
            pagesSlider.style.transform = `translateX(-${(100 / totalPages) * pageIndex}%)`;
            pagesSlider.dataset.currentPage = pageIndex;
            paginationDots.querySelectorAll('.pagination-dot').forEach((dot, idx) => {
                dot.classList.toggle('active', idx === pageIndex);
            });
        };
        
        let startX, isDragging = false, isHorizontalSwipe = false;
        pageContainer.addEventListener('touchstart', e => {
            startX = e.touches[0].clientX;
            isDragging = true;
            pagesSlider.style.transition = 'none';
            isHorizontalSwipe = false;
        }, { passive: true });

        pageContainer.addEventListener('touchmove', e => {
            if (!isDragging) return;
            const diffX = e.touches[0].clientX - startX;
            if (!isHorizontalSwipe && Math.abs(diffX) > 10) {
                isHorizontalSwipe = true;
            }
            if (isHorizontalSwipe) {
                e.preventDefault();
                const currentPage = parseInt(pagesSlider.dataset.currentPage);
                const offset = -(currentPage * pageContainer.offsetWidth) + diffX;
                pagesSlider.style.transform = `translateX(${offset}px)`;
            }
        }, { passive: false });

        pageContainer.addEventListener('touchend', e => {
            if (!isDragging || !isHorizontalSwipe) {
                isDragging = false;
                return;
            };
            isDragging = false;
            pagesSlider.style.transition = 'transform 0.3s ease';
            const finalX = e.changedTouches[0].clientX;
            const diffX = finalX - startX;
            const currentPage = parseInt(pagesSlider.dataset.currentPage);
            const swipeThreshold = pageContainer.offsetWidth * 0.2;

            if (diffX < -swipeThreshold && currentPage < totalPages - 1) {
                goToPage(currentPage + 1);
            } else if (diffX > swipeThreshold && currentPage > 0) {
                goToPage(currentPage - 1);
            } else {
                goToPage(currentPage);
            }
        });

        stopsDiv.appendChild(pageContainer);
    } else {
    const stopsColumnsDiv = document.createElement('div');
    stopsColumnsDiv.className = 'stops-columns-container';
    // --- INICIO: Lógica modificada para forzar dos columnas ---
    // Usaremos siempre 2 columnas, a menos que solo haya 1 parada en total.
    const columnCount = stopObjects.length > 1 ? 2 : 1;
    // --- FIN: Lógica modificada ---
    for (let colIndex = 0; colIndex < columnCount; colIndex++) {
            const column = document.createElement('div');
            column.style.cssText = `width:${columnCount === 1 ? '100%' : 'calc(50% - 5px)'};`;
            const stopsPerCol = Math.ceil(stopObjects.length / columnCount);
            const colStartIndex = colIndex * stopsPerCol;
            const colStops = stopObjects.slice(colStartIndex, colStartIndex + stopsPerCol);
            colStops.forEach(stopObj => column.appendChild(createStopCheckbox(seatNumber, stopObj, targetSeatsSet)));
            stopsColumnsDiv.appendChild(column);
        }
        stopsDiv.appendChild(stopsColumnsDiv);
    }

    return stopsDiv;
}

function createStopCheckbox(seatNumber, stopObj, targetSeatsSet = null) {
    const stopDiv = document.createElement('div');
    stopDiv.className = 'stop-checkbox';
    
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.id = `modal-seat-${seatNumber}-stop-${stopObj.name.replace(/\s+/g, '-')}`;
    checkbox.dataset.seat = seatNumber;
    checkbox.dataset.stop = stopObj.name;

    const representativeSeat = targetSeatsSet ? [...targetSeatsSet][0] : seatNumber;
    const sourceSeatElement = document.querySelector(`.seat[data-seat="${representativeSeat}"], .standing-seat[data-seat="${representativeSeat}"]`);
    if (sourceSeatElement) {
        const sourceCheckbox = sourceSeatElement.querySelector(`input[data-stop="${stopObj.name}"]`);
        if (sourceCheckbox && sourceCheckbox.checked) {
            checkbox.checked = true;
        }
    }

    checkbox.addEventListener('change', function() {
        const isChecked = this.checked;
        const stopName = this.dataset.stop;
        
        let seatsToUpdate;
        if (targetSeatsSet) {
            seatsToUpdate = targetSeatsSet;
        } else {
            const clickedSeatNum = parseInt(this.dataset.seat);
            seatsToUpdate = new Set();
            if (isMultiSelectModeActive && selectedSeats.size > 0) {
                selectedSeats.forEach(s => seatsToUpdate.add(s));
                seatsToUpdate.add(clickedSeatNum);
            } else {
                seatsToUpdate.add(clickedSeatNum);
            }
        }

        seatsToUpdate.forEach(sNum => {
            const mainSeatElement = document.querySelector(`.seat[data-seat="${sNum}"], .standing-seat[data-seat="${sNum}"]`);
            if (mainSeatElement) {
                const targetCheckbox = mainSeatElement.querySelector(`input[data-stop="${stopName}"]`);
                if (targetCheckbox && targetCheckbox.checked !== isChecked) {
                    targetCheckbox.checked = isChecked;
                }
                updateSeatStatus(sNum);
            }
        });
        
        if (!targetSeatsSet && isMultiSelectModeActive) {
            exitMultiSelectMode();
        }

        if (isAutoFoldEnabled && this.checked && !targetSeatsSet && !isMultiSelectModeActive) {
            this.closest('.stops').style.display = 'none';
        }
        
        populateStopsControls();
    });

    const label = document.createElement('label');
    label.htmlFor = checkbox.id;
    
    const stopNameHTML = stopObj.bold ? `<strong>${stopObj.name}</strong>` : stopObj.name;
    label.innerHTML = stopNameHTML;
    label.title = stopObj.name;
    
    const specialClass = getStopClass(stopObj.name);
    if (specialClass) {
        const span = document.createElement('span');
        span.className = specialClass;
        span.innerHTML = stopNameHTML;
        label.innerHTML = '';
        label.appendChild(span);
    }
    
    stopDiv.appendChild(checkbox);
    stopDiv.appendChild(label);
    return stopDiv;
}


function createSeats() {
    if (!currentTrain || !trainRoutes[currentTrain]) return;
    const currentSeatStates = {};
    document.querySelectorAll('.seat:not(.standing-seat)').forEach(seat => {
        const seatNumber = parseInt(seat.dataset.seat);
        const checkedStops = Array.from(seat.querySelectorAll('input[type="checkbox"]:checked')).map(cb => cb.dataset.stop);
        if (checkedStops.length > 0) currentSeatStates[seatNumber] = checkedStops;
    });

    const fragment = document.createDocumentFragment();
    const stopObjects = stopsInverted ? [...trainRoutes[currentTrain].stops].reverse() : trainRoutes[currentTrain].stops;
    const maxSeats = parseInt(document.getElementById('maxSeats').value) || 265;
    let seatNumbers = Array.from({ length: maxSeats }, (_, i) => i + 1);
    if (areSeatsInverted) seatNumbers.reverse();

    seatNumbers.forEach(seatNumber => {
        const seatDiv = document.createElement('div');
        seatDiv.className = 'seat';
        seatDiv.dataset.seat = seatNumber;

        const seatNumberDiv = document.createElement('div');
        seatNumberDiv.className = 'seat-number';
        seatNumberDiv.textContent = seatNumber;
        addSeatEventListeners(seatNumberDiv);

        const stopsUI = createPaginatedStopsUI(seatNumber, stopObjects);

        seatDiv.appendChild(seatNumberDiv);
        seatDiv.appendChild(stopsUI);
        fragment.appendChild(seatDiv);
    });

    if(seatsContainer) {
        seatsContainer.innerHTML = '';
        seatsContainer.appendChild(fragment);
    }

    for (const seatNumber in currentSeatStates) {
        const seatElement = document.querySelector(`.seat[data-seat="${seatNumber}"]`);
        if (seatElement) {
            currentSeatStates[seatNumber].forEach(stopName => {
                const checkbox = seatElement.querySelector(`input[data-stop="${stopName}"]`);
                if (checkbox) checkbox.checked = true;
            });
            updateSeatStatus(parseInt(seatNumber));
        }
    }
}

function createStandingInputs() {
    if (!currentTrain || !trainRoutes[currentTrain]) return;
    const standingContentDiv = document.getElementById('standingContent');
    if(!standingContentDiv) return;
    standingContentDiv.innerHTML = '';
    const stopObjects = stopsInverted ? [...trainRoutes[currentTrain].stops].reverse() : trainRoutes[currentTrain].stops;

    for (let i = 301; i <= 315; i++) {
        const standingDiv = document.createElement('div');
        standingDiv.className = 'seat standing-seat';
        standingDiv.dataset.seat = i;
        
        const numberDiv = document.createElement('div');
        numberDiv.className = 'standing-number';
        numberDiv.textContent = i;
        addSeatEventListeners(numberDiv);

        const nearestSeatField = document.createElement('input');
        nearestSeatField.type = 'number';
        nearestSeatField.className = 'standing-field';
        nearestSeatField.placeholder = 'Asiento cercano';
        nearestSeatField.addEventListener('change', () => {
            saveDataToLocalStorage();
            if (plantillasSection.style.display === 'block') {
                regenerateActiveTemplate();
            }
            if (currentInterventionMode === 'fast') {
                renderFastModeUI();
            }
        });
        
        const stopsUI = createPaginatedStopsUI(i, stopObjects);
        
        standingDiv.appendChild(numberDiv);
        standingDiv.appendChild(nearestSeatField);
        standingDiv.appendChild(stopsUI);
        standingContentDiv.appendChild(standingDiv);
    }
}

function undoLastUnmark() {
    if (unmarkedHistory.length === 0) return;

    const lastAction = unmarkedHistory.pop();
    const affectedSeats = new Set();
    lastAction.forEach(action => {
        const seatElement = document.querySelector(`.seat[data-seat="${action.seat}"], .standing-seat[data-seat="${action.seat}"]`);
        if (seatElement) {
            const checkbox = seatElement.querySelector(`input[data-stop="${action.stop}"]`);
            if (checkbox && !checkbox.checked) {
                checkbox.checked = true;
                affectedSeats.add(parseInt(action.seat));
            }
        }
    });

    affectedSeats.forEach(seatNumber => {
        updateSeatStatus(seatNumber);
    });

    updateAllTotals();
    saveDataToLocalStorage();
    populateStopsControls();

    const undoBtn = document.getElementById('undoDesmarcarButton');
    if (undoBtn) {
        undoBtn.disabled = unmarkedHistory.length === 0;
    }
}

function getCurrentlyMarkedStops() {
    const markedStops = new Set();
    document.querySelectorAll('.seat input[type="checkbox"]:checked, .standing-seat input[type="checkbox"]:checked').forEach(checkbox => {
        markedStops.add(checkbox.dataset.stop);
    });
    
    const originalOrder = trainRoutes[currentTrain].stops.map(s => s.name);
    return Array.from(markedStops).sort((a, b) => originalOrder.indexOf(a) - originalOrder.indexOf(b));
}

function populateStopsControls() {
    if (!currentTrain || !paradasContent) return;
    paradasContent.innerHTML = '';
    const fragment = document.createDocumentFragment();

    const modeButtonsContainer = document.createElement('div');
    modeButtonsContainer.className = 'paradas-main-buttons';

    const desmarcarModeBtn = document.createElement('button');
    desmarcarModeBtn.textContent = 'Desmarcar';
    desmarcarModeBtn.className = 'sidebar-button';

    const filtrarModeBtn = document.createElement('button');
    filtrarModeBtn.textContent = 'Filtrar';
    filtrarModeBtn.className = 'sidebar-button';
    
    modeButtonsContainer.appendChild(desmarcarModeBtn);
    modeButtonsContainer.appendChild(filtrarModeBtn);
    fragment.appendChild(modeButtonsContainer);
    
    const desmarcarContainer = document.createElement('div');
    desmarcarContainer.id = 'desmarcar-controls';
    desmarcarContainer.style.display = 'none';

    const filtrarContainer = document.createElement('div');
    filtrarContainer.id = 'filtrar-controls';
    filtrarContainer.style.display = 'none';

    desmarcarModeBtn.addEventListener('click', () => {
        const isVisible = desmarcarContainer.style.display === 'block';
        desmarcarContainer.style.display = isVisible ? 'none' : 'block';
        filtrarContainer.style.display = 'none';
        desmarcarModeBtn.classList.toggle('active', !isVisible);
        filtrarModeBtn.classList.remove('active');
    });

    filtrarModeBtn.addEventListener('click', () => {
        const isVisible = filtrarContainer.style.display === 'block';
        filtrarContainer.style.display = isVisible ? 'none' : 'block';
        desmarcarContainer.style.display = 'none';
        filtrarModeBtn.classList.toggle('active', !isVisible);
        desmarcarModeBtn.classList.remove('active');
    });

    const markedStopNames = getCurrentlyMarkedStops();

    // --- INICIO DE LA LÓGICA MODIFICADA ---
    // Crear el botón "Deshacer" SIEMPRE, y su estado depende del historial.
    const undoButton = document.createElement('button');
    undoButton.id = 'undoDesmarcarButton';
    undoButton.textContent = 'Deshacer Borrado';
    undoButton.disabled = unmarkedHistory.length === 0;
    undoButton.addEventListener('click', undoLastUnmark);
    desmarcarContainer.appendChild(undoButton);
    // --- FIN DE LA LÓGICA MODIFICADA ---

    if (markedStopNames.length > 0) {
        const desmarcarButtonsContainer = document.createElement('div');
        desmarcarButtonsContainer.className = 'stops-buttons-container';
        
        const desmarcarTodasBtn = createResetButton('Todas', null, true);
        desmarcarButtonsContainer.appendChild(desmarcarTodasBtn);
        
        markedStopNames.forEach(stopName => {
            desmarcarButtonsContainer.appendChild(createResetButton(stopName, stopName));
        });
        desmarcarContainer.appendChild(desmarcarButtonsContainer);
    } else {
         // Si no hay paradas marcadas, pero sí hay historial, el botón Deshacer ya será visible.
         // Solo mostramos el mensaje si realmente no hay nada que hacer.
        if (unmarkedHistory.length === 0) {
            desmarcarContainer.innerHTML += '<p class="no-stops-message">No hay paradas marcadas para desmarcar.</p>';
        }
    }
    
    if (markedStopNames.length > 0) {
        const filtrarButtonsContainer = document.createElement('div');
        filtrarButtonsContainer.className = 'stops-filter-container';
        
        const limpiarFiltroBtn = document.createElement('button');
        limpiarFiltroBtn.className = 'filterStopButton clear-filter-btn';
        limpiarFiltroBtn.textContent = 'Limpiar Filtro';
        limpiarFiltroBtn.onclick = () => {
            activeStopFilter = null;
            document.querySelectorAll('#filtrar-controls .filterStopButton').forEach(b => b.classList.remove('active'));
            if (plantillasSection.style.display === 'block') {
                regenerateActiveTemplate();
            }
             if (currentInterventionMode === 'fast') {
                renderFastModeUI();
            }
        };
        filtrarButtonsContainer.appendChild(limpiarFiltroBtn);

        markedStopNames.forEach(stopName => {
            const filterBtn = document.createElement('button');
            filterBtn.className = 'filterStopButton';
            
            const stopObj = trainRoutes[currentTrain].stops.find(s => s.name === stopName);
            if (stopObj && stopObj.bold) {
                filterBtn.innerHTML = `<strong>${stopName}</strong>`;
            } else {
                filterBtn.textContent = stopName;
            }

            if (stopName === activeStopFilter) {
                filterBtn.classList.add('active');
            }
            filterBtn.onclick = () => {
                activeStopFilter = stopName;
                document.querySelectorAll('#filtrar-controls .filterStopButton').forEach(b => b.classList.remove('active'));
                filterBtn.classList.add('active');

                if (currentInterventionMode === 'fast') {
                    renderFastModeUI();
                } else if (plantillasSection.style.display !== 'block') {
                    switchToView('plantillas');
                } else {
                    regenerateActiveTemplate();
                }
            };
            filtrarButtonsContainer.appendChild(filterBtn);
        });
        filtrarContainer.appendChild(filtrarButtonsContainer);
    } else {
        filtrarContainer.innerHTML = '<p class="no-stops-message">No hay paradas marcadas para filtrar.</p>';
    }

    function createResetButton(text, dataStop = null, isAllButton = false) {
        const button = document.createElement('button');
        button.className = 'resetStopButton';
        if (isAllButton) {
            button.classList.add('reset-all-stops-actual-btn');
            button.innerHTML = text;
        } else {
            const stopObj = trainRoutes[currentTrain].stops.find(s => s.name === text);
            if (stopObj && stopObj.bold) {
                button.innerHTML = `<strong>${text}</strong>`;
            } else {
                button.innerHTML = text;
            }
        }
        if (dataStop) button.dataset.stop = dataStop;
        button.onclick = (e) => { e.preventDefault(); e.stopPropagation(); desmarcarParadas(dataStop); };
        return button;
    }

    function desmarcarParadas(stopName = null) {
        let selector = '.seat input[type="checkbox"]:checked, .standing-seat input[type="checkbox"]:checked';
        if (stopName) selector = `.seat input[type="checkbox"][data-stop="${stopName}"]:checked, .standing-seat input[type="checkbox"][data-stop="${stopName}"]:checked`;
        const checkboxes = document.querySelectorAll(selector);

        if (!stopName) {
            currentServiceData.enlace_seats = [];
            currentServiceData.atencion_seats = [];
        }

        if (checkboxes.length === 0 && !stopName) {
            document.querySelectorAll('.seat, .standing-seat').forEach(seat => {
                updateSeatStatus(seat.dataset.seat);
            });
            saveDataToLocalStorage();
            populateStopsControls();
            if(plantillasSection.style.display === 'block'){
                regenerateActiveTemplate();
            }
             if (currentInterventionMode === 'fast') {
                renderFastModeUI();
            }
            return;
        }

        if (checkboxes.length === 0) return;

        const currentUnmarkedAction = Array.from(checkboxes).map(cb => ({ seat: cb.dataset.seat, stop: cb.dataset.stop }));
        if (currentUnmarkedAction.length > 0) {
            unmarkedHistory.push(currentUnmarkedAction);
            if (unmarkedHistory.length > 5) unmarkedHistory.shift();
        }

        const affectedSeats = new Set();
        checkboxes.forEach(checkbox => {
            const seatNumber = parseInt(checkbox.dataset.seat);
            checkbox.checked = false;
            
            if (seatNumber >= 301 && seatNumber <= 315) {
                const seatElement = checkbox.closest('.standing-seat');
                if (seatElement) {
                    const remainingChecked = seatElement.querySelector('input[type="checkbox"]:checked');
                    if (!remainingChecked) {
                        const nearestSeatInput = seatElement.querySelector('.standing-field');
                        if (nearestSeatInput) {
                            nearestSeatInput.value = '';
                        }
                    }
                }
            }

            if (!isNaN(seatNumber)) affectedSeats.add(seatNumber);
        });
        
        affectedSeats.forEach(seatNumber => {
            try { updateSeatStatus(seatNumber); } 
            catch (error) { console.error(`Error actualizando asiento ${seatNumber}:`, error); }
        });

        saveDataToLocalStorage();
        populateStopsControls();
        if(plantillasSection.style.display === 'block'){
            regenerateActiveTemplate();
        }
         if (currentInterventionMode === 'fast') {
            renderFastModeUI();
        }
    }
    
    fragment.appendChild(desmarcarContainer);
    fragment.appendChild(filtrarContainer);
    
    const invertButtonClone = invertStopsButton.cloneNode(true);
    invertButtonClone.style.display = 'block';
    invertButtonClone.addEventListener('click', () => { 
        const markedCheckboxes = {};
        document.querySelectorAll('.seat input[type="checkbox"]:checked, .standing-seat input[type="checkbox"]:checked').forEach(checkbox => {
            const seatNumber = checkbox.dataset.seat;
            const stopName = checkbox.dataset.stop;
            if (!markedCheckboxes[seatNumber]) markedCheckboxes[seatNumber] = [];
            markedCheckboxes[seatNumber].push(stopName);
        });
        stopsInverted = !stopsInverted;
        createSeats();
        createStandingInputs();
        populateStopsControls();
        for (const seatNumber in markedCheckboxes) {
            const stops = markedCheckboxes[seatNumber];
            const seatElement = document.querySelector(`.seat[data-seat="${seatNumber}"], .standing-seat[data-seat="${seatNumber}"]`);
            if (seatElement) {
                stops.forEach(stopName => {
                    const checkbox = seatElement.querySelector(`input[data-stop="${stopName}"]`);
                    if (checkbox) checkbox.checked = true;
                });
                updateSeatStatus(parseInt(seatNumber));
            }
        }
        updateAllTotals();
        saveDataToLocalStorage();
        if (currentInterventionMode === 'fast') {
             renderFastModeUI();
        }
    });
    fragment.appendChild(invertButtonClone);

    paradasContent.appendChild(fragment);
}


function showAllSeats() { 
    if (searchBox) searchBox.value = ''; 
    document.querySelectorAll('.inline-show-all').forEach(button => button.remove()); 
    const seats = document.querySelectorAll('.seat');
    seats.forEach(seat => seat.style.display = seat.classList.contains('standing-seat') ? 'flex' : 'block');
    if (standingSection) standingSection.style.display = 'block';
}

function getSeatStatus(seatNumber) {
    if (!seatNumber || isNaN(parseInt(seatNumber))) return '';
    const seatElement = document.querySelector(`.seat[data-seat="${seatNumber}"], .standing-seat[data-seat="${seatNumber}"]`);
    if (!seatElement) return '';
    const checkedCheckboxes = seatElement.querySelectorAll('input[type="checkbox"]:checked');
    if (checkedCheckboxes && checkedCheckboxes.length > 0) {
        let specialClass = '';
        const classPriorities = ['facultativa-autobus', 'facultativa-ot', 'facultativa', 'ot', 'microbus', 'autobus'];
        
        for (const priority of classPriorities) {
            for (const checkbox of checkedCheckboxes) {
                const stopName = checkbox.dataset.stop;
                const currentClass = getStopClass(stopName);
                if (currentClass === priority) {
                    specialClass = currentClass;
                    break;
                }
            }
            if (specialClass) break;
        }
        return specialClass || 'occupied';
    }
    return '';
}

function isSeatForStop(seatNumber, stopName) {
    if (!stopName) return true;
    const seatElement = document.querySelector(`.seat[data-seat="${seatNumber}"], .standing-seat[data-seat="${seatNumber}"]`);
    if (!seatElement) return false;
    const checkbox = seatElement.querySelector(`input[data-stop="${stopName}"]`);
    return checkbox && checkbox.checked;
}

function getStandingPassengerMap() {
    const saMap = {};
    const standingSeats = document.querySelectorAll('.standing-seat');
    standingSeats.forEach(seat => {
        const saNumber = seat.dataset.seat;
        const nearestSeatInput = seat.querySelector('.standing-field');
        const nearestSeat = nearestSeatInput ? nearestSeatInput.value : null;
        const hasStopsChecked = seat.querySelector('input[type="checkbox"]:checked');

        if (nearestSeat && hasStopsChecked) {
            if (!saMap[nearestSeat]) {
                saMap[nearestSeat] = [];
            }
            saMap[nearestSeat].push(saNumber);
        }
    });
    return saMap;
}

function generateGenericLayout(targetContainer) { 
    if (!currentTrain) {
        if(targetContainer) targetContainer.innerHTML = '<p style="text-align:center; margin-top: 30px; font-weight: bold;">Cargue un tren para ver la plantilla.</p>';
        return;
    }
    const maxSeats = parseInt(document.getElementById('maxSeats').value) || 0;
    const saMap = getStandingPassengerMap();
    let baseLayout = [];

    const numDataRows = Math.ceil(maxSeats / 4);
    let totalVisualRowsToConsider = maxSeats > 0 ? numDataRows + Math.abs(leftColumnShiftOffset) : Math.max(1, Math.abs(leftColumnShiftOffset));

    for (let visualRowIdx = 0; visualRowIdx < totalVisualRowsToConsider; visualRowIdx++) {
        let dataRowForShiftedData = visualRowIdx - leftColumnShiftOffset;
        let s1 = null, s2 = null, s3_inv = null, s4_inv = null;
        if (dataRowForShiftedData >= 0 && dataRowForShiftedData < numDataRows) {
            const base = (dataRowForShiftedData * 4) + 1;
            if (base <= maxSeats) s1 = base;
            if (base + 1 <= maxSeats) s2 = base + 1;
            if (base + 2 <= maxSeats) s3_inv = base + 2;
            if (base + 3 <= maxSeats) s4_inv = base + 3;
        }

        let dataRowForStaticData = visualRowIdx;
        let s1_inv_static = null, s2_inv_static = null, s3_static = null, s4_static = null;
        if (dataRowForStaticData >= 0 && dataRowForStaticData < numDataRows) {
            const base = (dataRowForStaticData * 4) + 1;
            if (base <= maxSeats) s1_inv_static = base;
            if (base + 1 <= maxSeats) s2_inv_static = base + 1;
            if (base + 2 <= maxSeats) s3_static = base + 2;
            if (base + 3 <= maxSeats) s4_static = base + 3;
        }

        let c1, c2, c3, c4;
        if (isSeatsHorizontallyInverted) {
            c1 = s3_inv; c2 = s4_inv; c3 = s2_inv_static; c4 = s1_inv_static;
        } else {
            c1 = s1; c2 = s2; c3 = s4_static; c4 = s3_static;
        }
        
        const currentRowSeats = [c1, c2, null, c3, c4];
        if (!currentRowSeats.every(s => s === null)) {
            baseLayout.push({ type: 'seats', seats: currentRowSeats });
        }
    }
     if (baseLayout.length === 0 && maxSeats === 0) {
        baseLayout.push({ type: 'seats', seats: [null, null, null, null, null] });
    }

    const finalLayout = [];
    baseLayout.forEach(row => {
        const saColumnsForThisRow = {};
        row.seats.forEach((seatNum, colIndex) => {
            if (seatNum && saMap[seatNum]) {
                saColumnsForThisRow[colIndex] = saMap[seatNum];
            }
        });

        if (Object.keys(saColumnsForThisRow).length > 0) {
            let maxSAsInOneColumn = 0;
            for (const colIndex in saColumnsForThisRow) {
                maxSAsInOneColumn = Math.max(maxSAsInOneColumn, saColumnsForThisRow[colIndex].length);
            }
            
            const saRowsToAdd = [];
            for (let i = 0; i < maxSAsInOneColumn; i++) {
                const newSaRowSeats = Array(5).fill(null);
                for (const colIndex in saColumnsForThisRow) {
                    if (saColumnsForThisRow[colIndex][i]) {
                        newSaRowSeats[parseInt(colIndex)] = saColumnsForThisRow[colIndex][i];
                    }
                }
                saRowsToAdd.push({ type: 'sa_seat', seats: newSaRowSeats });
            }
            finalLayout.push(...saRowsToAdd.reverse());
        }
        finalLayout.push(row);
    });

    if (isPlantillaInverted) {
        finalLayout.reverse();
    }

    let html = '<div class="plantilla-trd594">';
    html += `<div class="trd-space" style="height: 20px;"></div>`;
    finalLayout.forEach(rowItem => {
        html += '<div class="trd-seats-row">';
        rowItem.seats.forEach(seat => {
            if (seat === null) {
                html += rowItem.type === 'seats' ? '<div class="trd-empty"></div>' : '<div class="trd-placeholder">--</div>';
            } else {
                const seatNum = parseInt(seat);
                let seatClass = '';
                if (!activeStopFilter || isSeatForStop(seatNum, activeStopFilter)) {
                    seatClass = getSeatStatus(seatNum);
                }

                let extraMarkerClass = '';
                const hasAtencion = currentServiceData.atencion_seats && currentServiceData.atencion_seats.includes(seatNum);
                const hasEnlace = currentServiceData.enlace_seats && currentServiceData.enlace_seats.includes(seatNum);

                if (hasAtencion) {
                    extraMarkerClass = 'atencion-marker';
                } else if (hasEnlace) {
                    extraMarkerClass = 'enlace-marker';
                }
                
                const seatTypeClass = rowItem.type === 'seats' ? '' : 'trd-sa-seat';
                const seatContent = rowItem.type === 'seats' ? seatNum : 'SA';

                html += `<div class="trd-seat ${seatTypeClass} ${seatClass} ${extraMarkerClass}" data-seat="${seatNum}">${seatContent}</div>`;
            }
        });
        html += '</div>';
    });
    html += `<div class="trd-space" style="height: 20px;"></div>`;
    html += '</div>';

    if (targetContainer) {
        targetContainer.innerHTML = html;
    }
    
    if (targetContainer === plantillaContent) {
        setupTemplateSeatClickHandlers();
    } else if (targetContainer === fastModeSeatLayout) {
        setupFastModeSeatClickHandlers();
    }
    
    updateAllTotals();
}

if(resetAllButton) resetAllButton.addEventListener('click', function() { if (!currentTrain) return; const seatsToUpdate = new Set(); requestAnimationFrame(() => { const checkboxes = document.querySelectorAll('.seat input[type="checkbox"]:checked, .standing-seat input[type="checkbox"]:checked'); if (checkboxes.length === 0) return; checkboxes.forEach(checkbox => { checkbox.checked = false; seatsToUpdate.add(parseInt(checkbox.dataset.seat)); }); requestAnimationFrame(() => { document.querySelectorAll('.seat-number, .standing-number').forEach(element => { element.classList.remove('occupied', 'facultativa', 'ot', 'facultativa-ot', 'microbus', 'autobus', 'facultativa-autobus'); }); updateAllTotals(); saveDataToLocalStorage(); }); }); });
if(invertStopsButton) invertStopsButton.style.display = 'none';
const invertSeatsBtnEl = document.getElementById('invertSeatsButton'); 
if(invertSeatsBtnEl) invertSeatsBtnEl.addEventListener('click', function() { const seatStates = {}; document.querySelectorAll('.seat:not(.standing-seat)').forEach(seat => { const seatNumber = parseInt(seat.dataset.seat); const checkedStops = []; seat.querySelectorAll('input[type="checkbox"]:checked').forEach(checkbox => checkedStops.push(checkbox.dataset.stop)); if (checkedStops.length > 0) seatStates[seatNumber] = checkedStops;}); areSeatsInverted = !areSeatsInverted; updateInvertButtonState(); createSeats(); for (const seatNumber in seatStates) { const seatElement = document.querySelector(`.seat[data-seat="${seatNumber}"]:not(.standing-seat)`); if (seatElement) { seatStates[seatNumber].forEach(stopName => { const checkbox = seatElement.querySelector(`input[data-stop="${stopName}"]`); if (checkbox) checkbox.checked = true; }); updateSeatStatus(parseInt(seatNumber));}} updateAllTotals(); saveDataToLocalStorage(); });
function updateInvertButtonState() { const button = document.getElementById('invertSeatsButton'); if (!button) return; if (areSeatsInverted) { button.innerHTML = 'Asientos invertidos ↑↓'; button.setAttribute('data-active', 'true'); } else { button.innerHTML = 'Invertir asientos ↕️'; button.setAttribute('data-active', 'false');} }
if (toggleSeatsButton) toggleSeatsButton.addEventListener('click', function() { isSeatsExpanded = !isSeatsExpanded; const stopsElements = document.querySelectorAll('.stops'); stopsElements.forEach(stopsDiv => { stopsDiv.style.display = isSeatsExpanded ? 'block' : 'none';}); toggleSeatsButton.textContent = isSeatsExpanded ? 'Plegar Asientos' : 'Desplegar Asientos';});
showSeatsButtons.forEach(button => { button.addEventListener('click', function() { const showType = this.dataset.show; showAllSeats(); if (showType !== 'all') { const allMainSeats = document.querySelectorAll('.seat, .standing-seat'); allMainSeats.forEach(seat => { const seatNumberEl = seat.querySelector('.seat-number, .standing-number'); if (!seatNumberEl) return; const isOccupied = ['occupied', 'facultativa', 'ot', 'facultativa-ot', 'microbus', 'autobus', 'facultativa-autobus'].some(cls => seatNumberEl.classList.contains(cls)); if (!((showType === 'free' && !isOccupied) || (showType === 'occupied' && isOccupied))) { seat.style.display = 'none'; } });} if(standingSection) standingSection.style.display = (showType === 'free') ? 'none' : 'block'; });});
if(legendButton) legendButton.addEventListener('click', () => { if(legendModal) legendModal.style.display = 'block'; });
if(closeLegend) closeLegend.addEventListener('click', () => { if(legendModal) legendModal.style.display = 'none'; });

// --- INICIO: FUNCIÓN DE NAVEGACIÓN CORREGIDA Y MEJORADA ---
function navigateSeats(offset) {
    let seats, container;

    // 1. Determinar los elementos correctos según la vista activa
    if (plantillasSection.style.display === 'block') {
        seats = Array.from(document.querySelectorAll('#plantillaContent .trd-seat:not(.trd-empty):not(.trd-sa-seat)'));
        container = document.getElementById('plantillaContentScrollable');
    } else if (mainSection.style.display === 'flex' && currentInterventionMode === 'fast') {
        seats = Array.from(document.querySelectorAll('#fastModeSeatLayout .trd-seat:not(.trd-empty):not(.trd-sa-seat)'));
        container = document.getElementById('intervention-scroll-content');
    } else if (mainSection.style.display === 'flex' && currentInterventionMode === 'normal') {
        seats = Array.from(document.querySelectorAll('#intervention-scroll-content .seat:not(.standing-seat)'));
        container = document.getElementById('intervention-scroll-content');
    } else {
        return; 
    }

    if (!seats.length || !container) return;

    const containerRect = container.getBoundingClientRect();
    const containerCenter = containerRect.top + containerRect.height / 2;

    let closestSeat = { index: -1, distance: Infinity };

    // 2. Encontrar el asiento más cercano al centro del contenedor
    seats.forEach((seat, index) => {
        const seatRect = seat.getBoundingClientRect();
        const seatCenter = seatRect.top + seatRect.height / 2;
        const distance = Math.abs(containerCenter - seatCenter);

        if (distance < closestSeat.distance) {
            closestSeat = { index, distance };
        }
    });

    let currentIndex = closestSeat.index;
    if (currentIndex === -1) {
       currentIndex = 0; // Si no se encuentra ninguno, empezar desde el principio
    }

    // 3. Calcular el índice del asiento de destino
    let targetIndex;
    if (offset === Infinity) {
        targetIndex = seats.length - 1;
    } else if (offset === -Infinity) {
        targetIndex = 0;
    } else {
        targetIndex = currentIndex + offset;
    }

    // 4. Asegurarse de que el índice está dentro de los límites
    targetIndex = Math.max(0, Math.min(seats.length - 1, targetIndex));
    
    // 5. Desplazarse al asiento de destino
    seats[targetIndex]?.scrollIntoView({ behavior: 'smooth', block: 'center' });
}
// --- FIN: FUNCIÓN DE NAVEGACIÓN CORREGIDA Y MEJORADA ---

if (firstSeatButton) firstSeatButton.addEventListener('click', () => navigateSeats(-Infinity));
if (lastSeatButton) lastSeatButton.addEventListener('click', () => navigateSeats(Infinity));
if (prevJumpButton) prevJumpButton.addEventListener('click', () => navigateSeats(-jumpSize));
if (nextJumpButton) nextJumpButton.addEventListener('click', () => navigateSeats(jumpSize));

if (autoFoldButton) autoFoldButton.addEventListener('click', function() { isAutoFoldEnabled = !isAutoFoldEnabled; this.classList.toggle('active', isAutoFoldEnabled); this.innerHTML = isAutoFoldEnabled ? '⚪ Plegado auto <strong>ON</strong>' : '⚫ Plegado auto <strong>OFF</strong>'; saveDataToLocalStorage();});
document.addEventListener('DOMContentLoaded', initializeApp); 
function applyCustomSizeStyle(type, size, isPreview = false) { const styleId = isPreview ? `preview-${type}-style` : `custom-${type}-style`; let styleElement = document.getElementById(styleId); if (!styleElement) { styleElement = document.createElement('style'); styleElement.id = styleId; document.head.appendChild(styleElement);} let cssRule = ''; if (type === 'checkbox') { cssRule = `.stop-checkbox input[type="checkbox"] { width: ${size}px !important; height: ${size}px !important; }`;} else if (type === 'label') { cssRule = `.stop-checkbox label { font-size: ${size}px !important; }`;
} else if (type === 'seatIcon') {
        const fontSize = Math.round(size * 0.4); // 40% del tamaño total
        cssRule = `
            .trd-seat, .trd-empty, .trd-placeholder { 
                width: ${size}px !important; 
                height: ${size}px !important; 
            }
            .trd-seat {
                font-size: ${fontSize}px !important;
                line-height: ${size}px !important;
            }
             .trd-seat.trd-sa-seat {
                font-size: ${Math.round(fontSize * 1.1)}px !important; /* Hacemos 'SA' un poco más grande */
            }
        `;
    }
styleElement.textContent = cssRule; }
function removeCustomSizeStyle(type) { const previewStyle = document.getElementById(`preview-${type}-style`); const customStyle = document.getElementById(`custom-${type}-style`); if (previewStyle) previewStyle.remove(); if (customStyle) customStyle.remove(); }
function setupCheckboxSizeControls() { const slider = document.getElementById('checkboxSize'); const valueSpan = document.getElementById('checkboxSizeValue'); const numberInput = document.getElementById('checkboxSizeInput'); const applyBtn = document.getElementById('applyCheckboxSize'); const resetBtn = document.getElementById('resetCheckboxSize'); if (!slider || !valueSpan || !numberInput || !applyBtn || !resetBtn) return; const updateUI = (size) => { valueSpan.textContent = `${size}px`; slider.value = size; numberInput.value = size; applyCustomSizeStyle('checkbox', size, true);}; slider.addEventListener('input', () => updateUI(slider.value)); numberInput.addEventListener('input', () => updateUI(numberInput.value)); applyBtn.addEventListener('click', async () => { const size = slider.value; removeCustomSizeStyle('checkbox'); applyCustomSizeStyle('checkbox', size, false); localStorage.setItem('checkboxSize', size); await customAlert(`Tamaño del verificador: ${size}px.`); }); resetBtn.addEventListener('click', async () => { const defaultSize = 25; updateUI(defaultSize); removeCustomSizeStyle('checkbox'); localStorage.removeItem('checkboxSize'); await customAlert('Verificador restablecido.'); }); const savedSize = localStorage.getItem('checkboxSize'); if (savedSize) { updateUI(savedSize); applyCustomSizeStyle('checkbox', savedSize, false); } }
function setupLabelSizeControls() { const slider = document.getElementById('labelSize'); const valueSpan = document.getElementById('labelSizeValue'); const numberInput = document.getElementById('labelSizeInput'); const applyBtn = document.getElementById('applyLabelSize'); const resetBtn = document.getElementById('resetLabelSize'); if (!slider || !valueSpan || !numberInput || !applyBtn || !resetBtn) return; const updateUI = (size) => { valueSpan.textContent = `${size}px`; slider.value = size; numberInput.value = size; applyCustomSizeStyle('label', size, true); }; slider.addEventListener('input', () => updateUI(slider.value)); numberInput.addEventListener('input', () => updateUI(numberInput.value)); applyBtn.addEventListener('click', async () => { const size = slider.value; removeCustomSizeStyle('label'); applyCustomSizeStyle('label', size, false); localStorage.setItem('labelSize', size); await customAlert(`Tamaño de texto: ${size}px.`); }); resetBtn.addEventListener('click', async () => { const defaultSize = 13; updateUI(defaultSize); removeCustomSizeStyle('label'); localStorage.removeItem('labelSize'); await customAlert('Texto restablecido.'); }); const savedSize = localStorage.getItem('labelSize'); if (savedSize) { updateUI(savedSize); applyCustomSizeStyle('label', savedSize, false); } }

function setupJumpSizeControls() {
    const slider = document.getElementById('jumpSize'), valueSpan = document.getElementById('jumpSizeValue'), numberInput = document.getElementById('jumpSizeInput'), applyBtn = document.getElementById('applyJumpSize'), resetBtn = document.getElementById('resetJumpSize'); if (!slider || !valueSpan || !numberInput || !applyBtn || !resetBtn) return;
    const updateUI = (size) => { valueSpan.textContent = size; slider.value = size; numberInput.value = size; };
    const updateButtonLabels = (size) => { const prevLabel = document.getElementById('prevJumpValue'), nextLabel = document.getElementById('nextJumpValue'); if (prevLabel) prevLabel.textContent = size; if (nextLabel) nextLabel.textContent = size; };
    slider.addEventListener('input', () => updateUI(slider.value)); numberInput.addEventListener('input', () => updateUI(numberInput.value));
    applyBtn.addEventListener('click', async () => { const size = parseInt(slider.value, 10); jumpSize = size; updateButtonLabels(size); localStorage.setItem('jumpSize', size); await customAlert(`Nº de asientos para saltar configurado en: ${size}.`); });
    resetBtn.addEventListener('click', async () => { const defaultSize = 30; jumpSize = defaultSize; updateUI(defaultSize); updateButtonLabels(defaultSize); localStorage.removeItem('jumpSize'); await customAlert('Salto de asientos restablecido a 30.'); });
    const savedSize = localStorage.getItem('jumpSize'); if (savedSize) { const size = parseInt(savedSize, 10); jumpSize = size; updateUI(size); updateButtonLabels(size); } else updateButtonLabels(30);
}

function setupSeatIconSizeControls() {
    const slider = document.getElementById('seatIconSize');
    const valueSpan = document.getElementById('seatIconSizeValue');
    const numberInput = document.getElementById('seatIconSizeInput');
    const applyBtn = document.getElementById('applySeatIconSize');
    const resetBtn = document.getElementById('resetSeatIconSize');
    if (!slider || !valueSpan || !numberInput || !applyBtn || !resetBtn) return;

    const updateUI = (size) => {
        valueSpan.textContent = `${size}px`;
        slider.value = size;
        numberInput.value = size;
        applyCustomSizeStyle('seatIcon', size, true);
    };

    slider.addEventListener('input', () => updateUI(slider.value));
    numberInput.addEventListener('input', () => updateUI(numberInput.value));
    
    applyBtn.addEventListener('click', async () => {
        const size = slider.value;
        removeCustomSizeStyle('seatIcon');
        applyCustomSizeStyle('seatIcon', size, false);
        localStorage.setItem('seatIconSize', size);
        await customAlert(`Tamaño del icono de asiento: ${size}px.`);
    });

    resetBtn.addEventListener('click', async () => {
        const defaultSize = 40;
        updateUI(defaultSize);
        removeCustomSizeStyle('seatIcon');
        localStorage.removeItem('seatIconSize');
        await customAlert('Tamaño de icono restablecido.');
    });
    
    const savedSize = localStorage.getItem('seatIconSize');
    if (savedSize) {
        updateUI(savedSize);
        applyCustomSizeStyle('seatIcon', savedSize, false);
    } else {
         applyCustomSizeStyle('seatIcon', 40, false); // Aplicar el valor por defecto al iniciar
    }
}

function initializeAllAccordions() {
    document.querySelectorAll('.sidebar-accordion-content, #checkboxContent, #labelContent, #jumpContent, #seatIconContent').forEach(content => { content.style.cssText = 'display: none !important;'; });
    document.querySelectorAll('.sidebar-accordion-header .arrow-icon, #checkboxToggle, #labelToggle, #jumpToggle, #seatIconToggle').forEach(arrow => arrow.textContent = '▼');
    document.querySelectorAll('.sidebar-accordion-header').forEach(header => {
        const dataSection = header.getAttribute('data-section'); if (dataSection === 'gestion') return;
        const newHeader = header.cloneNode(true); header.parentNode.replaceChild(newHeader, header);
        newHeader.addEventListener('click', function() { const content = this.nextElementSibling; if (!content) return; const arrow = this.querySelector('.arrow-icon'); const isVisible = getComputedStyle(content).display === 'block'; document.querySelectorAll('.sidebar-accordion-content').forEach(c => { if (c !== content && getComputedStyle(c).display === 'block') { c.style.cssText = 'display: none !important;'; const h = c.previousElementSibling; if (h?.querySelector('.arrow-icon')) h.querySelector('.arrow-icon').textContent = '▼'; } }); if (isVisible) { content.style.cssText = 'display: none !important;'; if (arrow) arrow.textContent = '▼'; } else { content.style.cssText = 'display: block !important;'; if (arrow) arrow.textContent = '▲'; } });
    });
    const setupSubsection = function(titleSelector, contentId, toggleId) { const title = document.querySelector(titleSelector); if (!title) return; const newTitle = title.cloneNode(true); title.parentNode.replaceChild(newTitle, title); newTitle.addEventListener('click', function(e) { e.stopPropagation(); const content = document.getElementById(contentId); const toggle = document.getElementById(toggleId); if (!content || !toggle) return; const isVisible = getComputedStyle(content).display === 'block'; content.style.cssText = isVisible ? 'display: none !important;' : 'display: block !important;'; toggle.textContent = isVisible ? '▼' : '▲'; }); };
    setupSubsection('#checkboxSubsection .subsection-title', 'checkboxContent', 'checkboxToggle');
    setupSubsection('#labelSizeSubsection .subsection-title', 'labelContent', 'labelToggle');
    setupSubsection('#jumpSizeSubsection .subsection-title', 'jumpContent', 'jumpToggle');
    setupSubsection('#seatIconSizeSubsection .subsection-title', 'seatIconContent', 'seatIconToggle');
}
const standingTitleDiv = document.querySelector('#standingSection .section-title'); 
if (standingTitleDiv) { const newStandingTitle = standingTitleDiv.cloneNode(true); standingTitleDiv.parentNode.replaceChild(newStandingTitle, standingTitleDiv); newStandingTitle.addEventListener('click', function() { const standingContent = document.getElementById('standingContent'); const currentToggle = this.querySelector('#standingToggle'); if(standingContent && currentToggle){ const isVisible = getComputedStyle(standingContent).display === 'block'; standingContent.style.display = isVisible ? 'none' : 'block'; currentToggle.textContent = isVisible ? '▼' : '▲';}}); }
function applyUniformButtonStyle() { document.querySelectorAll('.sidebar-accordion-content button:not(.resetStopButton):not(.filterStopButton):not(#applyCheckboxSize):not(#resetCheckboxSize):not(#applyLabelSize):not(#resetLabelSize):not(#applyJumpSize):not(#resetJumpSize):not(#applySeatIconSize):not(#resetSeatIconSize):not(#loadTrainButton)').forEach(button => button.classList.add('sidebar-button')); } 
document.addEventListener('DOMContentLoaded', function() { const shareButton = document.getElementById('shareButton'); const shareModal = document.getElementById('shareModal'); const shareModalOverlay = document.getElementById('shareModalOverlay'); const closeShareModalButton = document.getElementById('closeShareModal'); const shareExportButton = document.getElementById('shareExportButton'); const shareImportButton = document.getElementById('shareImportButton'); const shareImportFileInput = document.getElementById('shareImportFileInput'); if (!shareButton || !shareModal || !shareModalOverlay || !closeShareModalButton || !shareExportButton || !shareImportButton || !shareImportFileInput) return; const closeModal = () => { shareModal.style.display = 'none'; shareModalOverlay.style.display = 'none'; }; shareButton.addEventListener('click', async () => { if(!currentTrain){ await customAlert("Cargue un tren para compartir datos."); return; } shareModal.style.display = 'block'; shareModalOverlay.style.display = 'block'; }); closeShareModalButton.addEventListener('click', closeModal); shareModalOverlay.addEventListener('click', closeModal); shareExportButton.addEventListener('click', () => { exportServiceData(); setTimeout(closeModal, 500); }); shareImportButton.addEventListener('click', () => shareImportFileInput.click()); shareImportFileInput.addEventListener('change', function(event) { if (event.target.files.length > 0) { importServiceData(event.target.files[0]); event.target.value = ''; setTimeout(closeModal, 500);}}); });
async function exportServiceData() {
    if (!currentTrain) {
        await customAlert("Seleccione un tren primero.");
        return;
    }
    const data = localStorage.getItem(`sireData_${currentTrain}`);
    if (!data) {
        await customAlert("No hay datos guardados para el tren actual.");
        return;
    }
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    a.download = `sire_servicio_${currentTrain}_${timestamp}.json`;
    a.href = url;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    await customAlert("Datos del servicio exportados.");
}
async function importServiceData(file) {
    if (!currentTrain) {
        await customAlert("Seleccione un tren para importar datos.");
        return;
    }
    const reader = new FileReader();
    reader.onload = async (e) => {
        try {
            const importedServiceData = JSON.parse(e.target.result);
            if (importedServiceData && importedServiceData.settings && importedServiceData.checked_seats) {
                if(await customConfirm(`Esto reemplazará los datos del servicio actual para el tren ${currentTrain}. ¿Continuar?`)){
                    localStorage.setItem(`sireData_${currentTrain}`, JSON.stringify(importedServiceData));
                    loadDataFromLocalStorage(currentTrain);
                    updateAllTotals();
                    await customAlert("Datos del servicio importados y aplicados.");
                }
            } else {
                await customAlert("Archivo de datos de servicio no válido.");
            }
        } catch (err) {
            await customAlert("Error al procesar el archivo.");
            console.error(err);
        }
    };
    reader.readAsText(file);
}

// --- MULTI-SELECT FUNCTIONS ---
function addSeatEventListeners(seatElement) {
    let touchStartX, touchStartY;
    const handlePress = (e) => { wasLongPress = false; if (e.type === 'touchstart') { touchStartX = e.touches[0].clientX; touchStartY = e.touches[0].clientY; } longPressTimer = setTimeout(() => { wasLongPress = true; e.preventDefault(); if (navigator.vibrate) navigator.vibrate(50); const seatNumber = parseInt(seatElement.closest('.seat').dataset.seat); if (!isMultiSelectModeActive) enterMultiSelectMode(seatNumber); else toggleSeatInMultiSelect(seatNumber); }, 500); };
    const handleRelease = () => { clearTimeout(longPressTimer); };
    const handleMove = (e) => {
        if (isMultiSelectModeActive) {
            e.preventDefault(); const targetElement = document.elementFromPoint(e.touches[0].clientX, e.touches[0].clientY);
            if (targetElement) { const seatDiv = targetElement.closest('.seat'); if (seatDiv && seatDiv.dataset.seat) { const seatNumber = parseInt(seatDiv.dataset.seat); if (!selectedSeats.has(seatNumber)) toggleSeatInMultiSelect(seatNumber); } }
            return; 
        }
        if (!longPressTimer) return;
        const touchEndX = e.touches[0].clientX; const touchEndY = e.touches[0].clientY;
        const diffX = Math.abs(touchEndX - touchStartX); const diffY = Math.abs(touchEndY - touchStartY);
        if (diffX > 10 || diffY > 10) handleRelease();
    };
    const handleClick = (e) => {
        if (wasLongPress) { e.preventDefault(); wasLongPress = false; return; }
        if (isMultiSelectModeActive) { e.preventDefault(); const seatNumber = parseInt(seatElement.closest('.seat').dataset.seat); toggleSeatInMultiSelect(seatNumber); return; }
        const stopsDiv = seatElement.nextElementSibling; const isCurrentlyVisible = stopsDiv.style.display === 'block';
        document.querySelectorAll('.stops').forEach(s => s.style.display = 'none');
        if (!isCurrentlyVisible) stopsDiv.style.display = 'block';
    };
    seatElement.addEventListener('mousedown', handlePress); seatElement.addEventListener('mouseup', handleRelease); seatElement.addEventListener('mouseleave', handleRelease);
    seatElement.addEventListener('touchstart', handlePress, { passive: false }); seatElement.addEventListener('touchend', handleRelease); seatElement.addEventListener('touchmove', handleMove, { passive: false });
    seatElement.addEventListener('click', handleClick);
}

function enterMultiSelectMode(seatNumber) { isMultiSelectModeActive = true; selectedSeats.add(seatNumber); document.querySelector(`.seat[data-seat="${seatNumber}"] .seat-number, .seat[data-seat="${seatNumber}"] .standing-number`)?.classList.add('multi-selected'); createMultiSelectFAB(); }
function exitMultiSelectMode() { isMultiSelectModeActive = false; selectedSeats.clear(); document.querySelectorAll('.multi-selected').forEach(el => el.classList.remove('multi-selected')); removeMultiSelectFAB(); }
function toggleSeatInMultiSelect(seatNumber) { const seatElement = document.querySelector(`.seat[data-seat="${seatNumber}"] .seat-number, .seat[data-seat="${seatNumber}"] .standing-number`); if (!seatElement) return; if (selectedSeats.has(seatNumber)) { selectedSeats.delete(seatNumber); seatElement.classList.remove('multi-selected'); } else { selectedSeats.add(seatNumber); seatElement.classList.add('multi-selected'); } if (selectedSeats.size === 0) exitMultiSelectMode(); else updateMultiSelectCounter(); }
function createMultiSelectFAB() { removeMultiSelectFAB(); const fab = document.createElement('button'); fab.id = 'multiSelectFab'; fab.className = 'multi-select-fab'; fab.innerHTML = `✔️<span id="multiSelectCounter">${selectedSeats.size}</span>`; const cancelBtn = document.createElement('div'); cancelBtn.id = 'multiSelectCancelBtn'; cancelBtn.innerHTML = '✕'; cancelBtn.onclick = (e) => { e.stopPropagation(); exitMultiSelectMode(); }; fab.appendChild(cancelBtn); fab.onclick = () => openPlantillaActionModal([...selectedSeats]); document.body.appendChild(fab); }
function removeMultiSelectFAB() { const fab = document.getElementById('multiSelectFab'); if (fab) fab.remove(); }
function updateMultiSelectCounter() { const counter = document.getElementById('multiSelectCounter'); if (counter) counter.textContent = selectedSeats.size; }

function toggleSeatInPlantillaSelect(seatNumber, seatElement) { if (plantillaSelectedSeats.has(seatNumber)) { plantillaSelectedSeats.delete(seatNumber); seatElement.classList.remove('plantilla-selected'); } else { plantillaSelectedSeats.add(seatNumber); seatElement.classList.add('plantilla-selected'); } if (plantillaSelectedSeats.size === 0) exitPlantillaMultiSelectMode(); else updatePlantillaFABCounter(); }
function createPlantillaFAB() { removePlantillaFAB(); const fab = document.createElement('button'); fab.id = 'plantillaFab'; fab.innerHTML = `✔️<span id="plantillaFabCounter">${plantillaSelectedSeats.size}</span>`; const cancelBtn = document.createElement('div'); cancelBtn.id = 'plantillaCancelBtn'; cancelBtn.innerHTML = '✕'; cancelBtn.onclick = (e) => { e.stopPropagation(); exitPlantillaMultiSelectMode(); }; fab.appendChild(cancelBtn); fab.onclick = () => openPlantillaActionModal([...plantillaSelectedSeats]); document.body.appendChild(fab); }
function updatePlantillaFABCounter() { const counter = document.getElementById('plantillaFabCounter'); if (counter) counter.textContent = plantillaSelectedSeats.size; }
function removePlantillaFAB() { const fab = document.getElementById('plantillaFab'); if (fab) fab.remove(); }
function exitPlantillaMultiSelectMode() { isPlantillaMultiSelectActive = false; plantillaSelectedSeats.clear(); document.querySelectorAll('.trd-seat.plantilla-selected').forEach(el => el.classList.remove('plantilla-selected')); removePlantillaFAB(); }

function openPlantillaActionModal(seats) {
    const modal = document.getElementById('plantillaActionModal'), overlay = document.getElementById('plantillaActionModalOverlay'), title = document.getElementById('plantillaActionModalTitle'), list = document.getElementById('plantillaSelectedSeatsList'), closeBtn = document.getElementById('closePlantillaActionModal');
    if (!modal || !overlay) return;
    if (seats.length > 1) { title.textContent = `Aplicar acción a ${seats.length} asientos`; list.textContent = `Asientos: ${seats.sort((a,b) => a-b).join(', ')}`; } else { title.textContent = `ASIENTO`; list.innerHTML = `<strong style="font-size: 30px;">${seats[0]}</strong>`; }
    renderPlantillaModalContent(seats); closeBtn.onclick = closePlantillaActionModal; modal.style.display = 'flex'; overlay.style.display = 'block';
}
function renderPlantillaModalContent(seats) {
    const content = document.getElementById('plantillaActionModalContent'); if (!content) return;
    content.innerHTML = ''; const seatsSet = new Set(seats);
    const invertButton = document.createElement('button'); invertButton.id = 'plantillaInvertStopsBtn'; invertButton.className = 'sidebar-button'; invertButton.textContent = stopsInverted ? 'Paradas Invertidas ↑' : 'Invertir Paradas ↓'; invertButton.onclick = () => { stopsInverted = !stopsInverted; saveDataToLocalStorage(); renderPlantillaModalContent(seats); }; content.appendChild(invertButton);
    const representativeSeat = seats[0]; const stopObjects = stopsInverted ? [...trainRoutes[currentTrain].stops].reverse() : trainRoutes[currentTrain].stops;
    const stopsUI = createPaginatedStopsUI(representativeSeat, stopObjects, seatsSet);
    content.appendChild(stopsUI);
    const stopsDiv = content.querySelector('.stops'); if (stopsDiv) stopsDiv.style.display = 'block';
}
function closePlantillaActionModal() { const modal = document.getElementById('plantillaActionModal'), overlay = document.getElementById('plantillaActionModalOverlay'); if (modal) modal.style.display = 'none'; if (overlay) overlay.style.display = 'none'; regenerateActiveTemplate(); updateAllTotals(); if (isPlantillaMultiSelectActive) exitPlantillaMultiSelectMode(); if (isMultiSelectModeActive) exitMultiSelectMode(); }

function setupScreenLock() { if (lockScreenButton) lockScreenButton.addEventListener('click', () => { if (screenLockOverlay) { document.querySelector('meta[name="viewport"]').setAttribute('content', 'width=device-width, initial-scale=1.0, user-scalable=no'); screenLockOverlay.style.display = 'flex'; } }); if (screenLockOverlay) screenLockOverlay.addEventListener('click', () => { const currentTime = new Date().getTime(), tapLength = currentTime - lastTap; if (tapLength < 300 && tapLength > 0) { screenLockOverlay.style.display = 'none'; document.querySelector('meta[name="viewport"]').setAttribute('content', 'width=device-width, initial-scale=1.0'); } lastTap = currentTime; }); }

// --- INICIO: FUNCIONES MODO RÁPIDO (Actualizadas y nuevas) ---
function toggleInterventionModeView() {
    const scrollContent = document.getElementById('intervention-scroll-content');
    
    if (currentInterventionMode === 'fast') {
        document.body.classList.add('fast-mode-active');
        if (headerNavigationControls) headerNavigationControls.style.display = 'none';
        if (fastModeStopsHeader) fastModeStopsHeader.style.display = 'flex';
        if (fastModeActionsFooter) fastModeActionsFooter.style.display = 'flex';

        normalModeSection.style.display = 'none';
        fastModeSection.style.display = 'block';
        fastModeControlsContainer.style.display = 'flex';
        renderFastModeUI();
    } else {
        document.body.classList.remove('fast-mode-active');
        if (headerNavigationControls) headerNavigationControls.style.display = 'flex';
        if (fastModeStopsHeader) fastModeStopsHeader.style.display = 'none';
        if (fastModeActionsFooter) fastModeActionsFooter.style.display = 'none';

        normalModeSection.style.display = 'block';
        fastModeSection.style.display = 'none';
        fastModeControlsContainer.style.display = 'none';
        activeFastModeAction = { special: null, stop: null };
    }
    
    // Recalcular padding
    if (interventionFooter.style.display === 'flex' && scrollContent) {
        let footerHeight = interventionFooter.offsetHeight;
        scrollContent.style.paddingBottom = `${footerHeight + 10}px`;
    }

    updateAllTotals();
}


function renderFastModeUI() {
    if (!currentTrain || !trainRoutes[currentTrain]) {
        fastModeSeatLayout.innerHTML = '<p style="text-align:center; margin-top: 30px; font-weight: bold;">Cargue un tren para usar el modo rápido.</p>';
        if(fastModeActionsFooter) fastModeActionsFooter.innerHTML = '';
        if(fastModeStopsHeader) fastModeStopsHeader.innerHTML = '';
        return;
    }
    generateGenericLayout(fastModeSeatLayout);
    renderFastModeControls();
}

function renderFastModeControls() {
    if(fastModeActionsFooter) fastModeActionsFooter.innerHTML = '';
    if(fastModeStopsHeader) fastModeStopsHeader.innerHTML = '';
    if (!currentTrain) return;

    // Fila de Acciones (Footer)
    const borrarBtn = createFastModeActionButton('Borrar', 'borrar', 'special');
    borrarBtn.classList.add('borrar-btn');
    if (fastModeActionsFooter) fastModeActionsFooter.appendChild(borrarBtn);

    const enlaceBtn = createFastModeActionButton('🔗 Enlace', 'enlace', 'special');
    if (fastModeActionsFooter) fastModeActionsFooter.appendChild(enlaceBtn);

    const atencionBtn = createFastModeActionButton('⚠️ Atención', 'atencion', 'special');
    if (fastModeActionsFooter) fastModeActionsFooter.appendChild(atencionBtn);

    // Fila de Paradas (Header)
    const stops = trainRoutes[currentTrain].stops;
    const frequentStops = stops.filter(s => s.frequent);
    const otherStops = stops.filter(s => !s.frequent);

    frequentStops.forEach(stop => {
        const stopBtn = createFastModeActionButton(stop.name, stop.name, 'stop');
        if (stop.bold) stopBtn.style.fontWeight = 'bold';
        const specialClass = getStopClass(stop.name);
        if (specialClass) {
            stopBtn.classList.add(specialClass);
        }
        if(fastModeStopsHeader) fastModeStopsHeader.appendChild(stopBtn);
    });

    if (otherStops.length > 0) {
        const otherBtn = createFastModeActionButton('+', 'other', 'other');
        otherBtn.onclick = openOtherStopsModal;
        if(fastModeStopsHeader) fastModeStopsHeader.appendChild(otherBtn);
    }
}


function createFastModeActionButton(text, action, type) {
    const button = document.createElement('button');
    button.className = 'action-button';
    button.textContent = text;
    button.dataset.action = action;
    button.dataset.type = type;

    if ((type === 'special' && activeFastModeAction.special === action) ||
        (type === 'stop' && activeFastModeAction.stop === action)) {
        button.classList.add('active');
    }

    if (type !== 'other') {
        button.onclick = () => setActiveFastModeAction(action, type);
    }
    return button;
}

function setActiveFastModeAction(action, type) {
    if (type === 'special') {
        if (action === 'borrar') {
            activeFastModeAction.stop = null;
        }
        activeFastModeAction.special = activeFastModeAction.special === action ? null : action;
    } else if (type === 'stop') {
        if (activeFastModeAction.special === 'borrar') {
            activeFastModeAction.special = null;
        }
        activeFastModeAction.stop = activeFastModeAction.stop === action ? null : action;
    }

    document.querySelectorAll('#fast-mode-actions-footer .action-button, #fastModeStopsHeader .action-button').forEach(btn => {
        const btnAction = btn.dataset.action;
        const btnType = btn.dataset.type;
        btn.classList.toggle('active', 
            (btnType === 'special' && activeFastModeAction.special === btnAction) ||
            (btnType === 'stop' && activeFastModeAction.stop === btnAction)
        );
    });
}

function setupFastModeSeatClickHandlers() {
    fastModeSeatLayout.querySelectorAll('.trd-seat').forEach(seat => {
        const seatNumber = parseInt(seat.dataset.seat);
        if (isNaN(seatNumber)) return;
        
        const newSeat = seat.cloneNode(true);
        if(seat.parentNode) seat.parentNode.replaceChild(newSeat, seat);
        
        newSeat.addEventListener('click', () => {
            if (!activeFastModeAction.special && !activeFastModeAction.stop) {
                openSeatInfoModal(seatNumber);
                return;
            }

            if (activeFastModeAction.special === 'borrar') {
                clearSeatState(seatNumber);
                return;
            }

            const stopAction = activeFastModeAction.stop;
            const specialAction = activeFastModeAction.special;

            if (stopAction) {
                const seatElement = document.querySelector(`.seat[data-seat="${seatNumber}"], .standing-seat[data-seat="${seatNumber}"]`);
                if (seatElement) {
                    const checkbox = seatElement.querySelector(`input[data-stop="${stopAction}"]`);
                    if (checkbox && !checkbox.checked) {
                        checkbox.checked = true;
                    }
                }
            }
            
            if (specialAction === 'enlace' || specialAction === 'atencion') {
                toggleSeatExtraState(seatNumber, specialAction);
            }
            
            updateSeatStatus(seatNumber);
            populateStopsControls();
        });
    });
}

function clearSeatState(seatNumber) {
    const seatElement = document.querySelector(`.seat[data-seat="${seatNumber}"], .standing-seat[data-seat="${seatNumber}"]`);
    if (!seatElement) return;

    seatElement.querySelectorAll('input[type="checkbox"]').forEach(cb => cb.checked = false);

    let index = currentServiceData.enlace_seats.indexOf(seatNumber);
    if (index > -1) currentServiceData.enlace_seats.splice(index, 1);
    
    index = currentServiceData.atencion_seats.indexOf(seatNumber);
    if (index > -1) currentServiceData.atencion_seats.splice(index, 1);

    updateSeatStatus(seatNumber);
    populateStopsControls();
}


function openOtherStopsModal() {
    const content = document.getElementById('otherStopsModalContent');
    content.innerHTML = '';
    const otherStops = trainRoutes[currentTrain].stops.filter(s => !s.frequent);
    
    // --- INICIO: Colorear botones en modal de otras paradas (con estado activo) ---
    otherStops.forEach(stop => {
        const button = document.createElement('button');
        button.textContent = stop.name;
        if (stop.bold) button.style.fontWeight = 'bold';
        
        // Añadir clase de color si es parada especial
        const specialClass = getStopClass(stop.name);
        if (specialClass) {
            button.classList.add(specialClass);
        }

        // Añadir clase 'active' si esta es la parada seleccionada actualmente
        if (activeFastModeAction.stop === stop.name) {
            button.classList.add('active');
        }

        button.onclick = () => {
            setActiveFastModeAction(stop.name, 'stop');
            closeOtherStopsModal();
        };
        content.appendChild(button);
    });
    // --- FIN: Colorear botones ---
    
    otherStopsModal.style.display = 'flex';
    otherStopsModalOverlay.style.display = 'block';
}

function closeOtherStopsModal() {
    otherStopsModal.style.display = 'none';
    otherStopsModalOverlay.style.display = 'none';
}

function openSeatInfoModal(seatNumber) {
    const title = document.getElementById('seatInfoModalTitle');
    const content = document.getElementById('seatInfoModalContent');
    if (!seatInfoModal || !title || !content) return;

    title.textContent = `Asiento ${seatNumber}`;
    
    const seatElement = document.querySelector(`.seat[data-seat="${seatNumber}"], .standing-seat[data-seat="${seatNumber}"]`);
    if (!seatElement) {
        content.innerHTML = '<p>Error: No se encontró el asiento.</p>';
    } else {
        const checkedCheckboxes = seatElement.querySelectorAll('input[type="checkbox"]:checked');
        if (checkedCheckboxes.length > 0) {
            content.innerHTML = '';
            checkedCheckboxes.forEach(cb => {
                const stopName = cb.dataset.stop;
                const stopRow = document.createElement('div');
                stopRow.className = 'info-stop-row';

                const stopNameSpan = document.createElement('span');
                stopNameSpan.innerHTML = `<strong>${stopName}</strong>`;
                stopRow.appendChild(stopNameSpan);

                if (currentInterventionMode === 'fast') {
                    const deleteBtn = document.createElement('button');
                    deleteBtn.textContent = 'Borrar';
                    deleteBtn.className = 'seat-info-delete-btn';
                    deleteBtn.onclick = () => {
                        const mainCheckbox = seatElement.querySelector(`input[data-stop="${stopName}"]`);
                        if (mainCheckbox) {
                            mainCheckbox.checked = false;
                            
                            const remainingCheckboxes = seatElement.querySelectorAll('input[type="checkbox"]:checked');
                            if (remainingCheckboxes.length === 0) {
                                // --- INICIO DE LA CORRECCIÓN ---
                                // Si el asiento queda libre, eliminamos también su estado de enlace o atención.
                                const seatNumInt = parseInt(seatNumber);
                                let enlaceIndex = currentServiceData.enlace_seats.indexOf(seatNumInt);
                                if (enlaceIndex > -1) {
                                    currentServiceData.enlace_seats.splice(enlaceIndex, 1);
                                }
                                
                                let atencionIndex = currentServiceData.atencion_seats.indexOf(seatNumInt);
                                if (atencionIndex > -1) {
                                    currentServiceData.atencion_seats.splice(atencionIndex, 1);
                                }
                                updateSeatStatus(seatNumber); // Volver a actualizar para quitar la forma especial
                                closeSeatInfoModal();
                                // --- FIN DE LA CORRECCIÓN ---
                            } else {
                                updateSeatStatus(seatNumber);
                                openSeatInfoModal(seatNumber);
                            }
                            
                            populateStopsControls();
                            renderFastModeUI();
                        }
                    };
                    stopRow.appendChild(deleteBtn);
                }
                content.appendChild(stopRow);
            });
        } else {
            content.innerHTML = '<p>Asiento Libre</p>';
        }
    }

    seatInfoModal.style.display = 'flex';
    seatInfoModalOverlay.style.display = 'block';
}

function closeSeatInfoModal() {
    if (seatInfoModal) seatInfoModal.style.display = 'none';
    if (seatInfoModalOverlay) seatInfoModalOverlay.style.display = 'none';
}