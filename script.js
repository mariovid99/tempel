// Tempel México - Sistema de Verificación de Empaque
// Simulación completa con datos locales y sistema de evidencias

class TemplePackageVerification {
    constructor() {
        this.isAnalyzing = false;
        this.history = [];
        this.stats = {
            approved: 0,
            alerts: 0,
            total: 0
        };
        
        // Nuevos datos para el sistema de evidencias
        this.evidenceData = null;
        this.currentFiles = [];
        this.filteredFiles = [];
        this.currentPage = 1;
        this.filesPerPage = 10;
        this.currentPath = '/evidencias';
        this.selectedFolder = null;
        
        this.initializeApp();
    }

    async initializeApp() {
        await this.loadEvidenceData();
        this.initializeEventListeners();
        this.initializeSidebar();
        this.loadInitialData();
        this.updateStats();
        this.generateAllFiles();
        this.updateEvidenceStats();
        
        // Inicializar datos de simulación para verificación de piezas
        this.initializePieceVerificationData();
    }

    initializePieceVerificationData() {
        // Datos simulados para las tres pruebas
        this.simulationSequence = [
            {
                op: "OP-2024-1234",
                expectedPieces: 5,
                actualPieces: 5, // Correcto
                photosNeeded: 1,
                status: 'correct'
            },
            {
                op: "OP-2024-1235", 
                expectedPieces: 15,
                actualPieces: 14, // Error - falta 1 pieza
                photosNeeded: 2,
                status: 'incorrect'
            },
            {
                op: "OP-2024-1236",
                expectedPieces: 25,
                actualPieces: 22, // Error - faltan 3 piezas (más notable)
                photosNeeded: 3, 
                status: 'incorrect'
            }
        ];
        
        this.currentSimulationIndex = 0;
        this.currentPhase = 'waiting'; // waiting, scanning, photographing, analyzing, completed
        this.currentPhotoIndex = 0;
        this.detectedPiecesPerPhoto = [];
        this.currentOPData = null;
    }

    async loadEvidenceData() {
        try {
            const response = await fetch('evidence-data.json');
            this.evidenceData = await response.json();
        } catch (error) {
            console.log('Using fallback evidence data');
            this.evidenceData = this.getFallbackEvidenceData();
        }
    }

    getFallbackEvidenceData() {
        return {
            historicalData: {
                years: {
                    "2024": {
                        totalOPs: 1250,
                        approved: 1156,
                        alerts: 94,
                        months: {
                            "10": { ops: Array.from({length: 100}, (_, i) => `OP-2024-${String(i + 1151).padStart(4, '0')}`) }
                        }
                    }
                }
            },
            sampleFiles: {
                fileTypes: [
                    { extension: "jpg", icon: "fas fa-file-image", color: "tempel-warning" },
                    { extension: "pdf", icon: "fas fa-file-pdf", color: "tempel-error" },
                    { extension: "txt", icon: "fas fa-file-alt", color: "tempel-gray" }
                ],
                standardFiles: [
                    { suffix: "_front.jpg" },
                    { suffix: "_side.jpg" },
                    { suffix: "_report.pdf" }
                ]
            }
        };
    }

    initializeEventListeners() {
        // Botón de escaneo de etiqueta
        const scanBtn = document.getElementById('scanBtn');
        if (scanBtn) {
            scanBtn.addEventListener('click', () => {
                this.scanOPLabel();
            });
        }

        // Botón principal de análisis (ahora para fotos)
        const analyzeBtn = document.getElementById('analyzeBtn');
        if (analyzeBtn) {
            analyzeBtn.addEventListener('click', () => {
                this.startPhotoCapture();
            });
        }

        // Botón de reset
        const resetBtn = document.getElementById('resetBtn');
        if (resetBtn) {
            resetBtn.addEventListener('click', () => {
                this.resetInterface();
            });
        }

        // Botones de verificación de error
        const operatorError = document.getElementById('operatorError');
        if (operatorError) {
            operatorError.addEventListener('click', () => {
                this.handleOperatorError();
            });
        }

        const systemError = document.getElementById('systemError');
        if (systemError) {
            systemError.addEventListener('click', () => {
                this.handleSystemError();
            });
        }

        // Modal
        const closeModal = document.getElementById('closeModal');
        if (closeModal) {
            closeModal.addEventListener('click', () => {
                this.closeModal();
            });
        }

        // Sidebar toggle para móvil
        const sidebarToggle = document.getElementById('sidebarToggle');
        if (sidebarToggle) {
            sidebarToggle.addEventListener('click', () => {
                this.toggleSidebar();
            });
        }

        // Overlay del sidebar
        const sidebarOverlay = document.getElementById('sidebarOverlay');
        if (sidebarOverlay) {
            sidebarOverlay.addEventListener('click', () => {
                this.closeSidebar();
            });
        }

        // Filtros de evidencias
        const searchOP = document.getElementById('searchOP');
        if (searchOP) {
            searchOP.addEventListener('input', () => {
                this.applyFilters();
            });
        }

        const filterYear = document.getElementById('filterYear');
        if (filterYear) {
            filterYear.addEventListener('change', () => {
                this.applyFilters();
            });
        }

        const filterFileType = document.getElementById('filterFileType');
        if (filterFileType) {
            filterFileType.addEventListener('change', () => {
                this.applyFilters();
            });
        }

        const filterStatus = document.getElementById('filterStatus');
        if (filterStatus) {
            filterStatus.addEventListener('change', () => {
                this.applyFilters();
            });
        }

        const clearFilters = document.getElementById('clearFilters');
        if (clearFilters) {
            clearFilters.addEventListener('click', () => {
                this.clearAllFilters();
            });
        }

        // Paginación
        const prevPage = document.getElementById('prevPage');
        if (prevPage) {
            prevPage.addEventListener('click', () => {
                if (this.currentPage > 1) {
                    this.currentPage--;
                    this.updateFilesTable();
                }
            });
        }

        const nextPage = document.getElementById('nextPage');
        if (nextPage) {
            nextPage.addEventListener('click', () => {
                const totalPages = Math.ceil(this.filteredFiles.length / this.filesPerPage);
                if (this.currentPage < totalPages) {
                    this.currentPage++;
                    this.updateFilesTable();
                }
            });
        }

        // Explorador de archivos (simulado) - para la sección original
        document.addEventListener('click', (e) => {
            if (e.target.closest('.file-item') && !e.target.closest('#evidenceSection')) {
                this.openFilePreview(e.target.closest('.file-item'));
            }
        });
    }

    initializeSidebar() {
        // Navegación del sidebar
        document.getElementById('navVerification')?.addEventListener('click', () => {
            this.showSection('verification');
        });

        document.getElementById('navEvidence')?.addEventListener('click', () => {
            this.showSection('evidence');
        });

        document.getElementById('navReports')?.addEventListener('click', () => {
            this.showSection('reports');
        });

        document.getElementById('navSettings')?.addEventListener('click', () => {
            this.showSection('settings');
        });
    }

    showSection(sectionName) {
        // Ocultar todas las secciones
        document.querySelectorAll('.section-content').forEach(section => {
            section.classList.add('hidden');
        });

        // Remover clase activa de todos los nav items
        document.querySelectorAll('.nav-item').forEach(item => {
            item.classList.remove('active');
        });

        // Mostrar la sección seleccionada
        const targetSection = document.getElementById(`${sectionName}Section`);
        if (targetSection) {
            targetSection.classList.remove('hidden');
        }

        // Activar el nav item correspondiente
        const activeNavItem = document.getElementById(`nav${sectionName.charAt(0).toUpperCase() + sectionName.slice(1)}`);
        if (activeNavItem) {
            activeNavItem.classList.add('active');
        }

        // Cargar datos específicos de la sección
        if (sectionName === 'evidence') {
            this.loadEvidenceSection();
        }

        // Cerrar sidebar en móvil
        this.closeSidebar();
    }

    // ============ VERIFICACIÓN DE PIEZAS CON IA ============

    async scanOPLabel() {
        console.log(`scanOPLabel llamada. currentSimulationIndex: ${this.currentSimulationIndex}, total: ${this.simulationSequence.length}`);
        
        if (this.currentSimulationIndex >= this.simulationSequence.length) {
            this.showNotification('Se han completado todas las simulaciones. Reiniciando...', 'info');
            this.currentSimulationIndex = 0;
        }

        this.currentOPData = this.simulationSequence[this.currentSimulationIndex];
        console.log(`Escaneando OP: ${this.currentOPData.op}, piezas: ${this.currentOPData.expectedPieces}, status: ${this.currentOPData.status}`);
        
        this.currentPhase = 'scanning';
        
        // Simular escaneo
        this.updateSystemStatus('Escaneando etiqueta...', 'scanning');
        
        await this.delay(1500);
        
        // Mostrar información de la OP
        this.displayOPInfo();
        this.currentPhase = 'ready_for_photos';
        
        // Habilitar botón de captura
        document.getElementById('scanBtn').style.display = 'none';
        document.getElementById('analyzeBtn').classList.remove('hidden');
        
        this.updateSystemStatus('OP Escaneada - Listo para capturar fotos', 'ready');
    }

    displayOPInfo() {
        const opInfo = document.getElementById('opInfo');
        const scannedOP = document.getElementById('scannedOP');
        const expectedPieces = document.getElementById('expectedPieces');
        const photosNeeded = document.getElementById('photosNeeded');

        if (opInfo && scannedOP && expectedPieces && photosNeeded) {
            scannedOP.textContent = this.currentOPData.op;
            expectedPieces.textContent = this.currentOPData.expectedPieces;
            photosNeeded.textContent = this.currentOPData.photosNeeded;
            
            opInfo.classList.remove('hidden');
            opInfo.classList.add('animate-fade-in');
        }

        // Mostrar progreso de fotos
        const photoProgress = document.getElementById('photoProgress');
        if (photoProgress) {
            photoProgress.classList.remove('hidden');
            this.updatePhotoProgress(0, this.currentOPData.photosNeeded);
        }
    }

    async startPhotoCapture() {
        if (this.currentPhase !== 'ready_for_photos') return;

        this.currentPhase = 'photographing';
        this.currentPhotoIndex = 0;
        this.detectedPiecesPerPhoto = [];

        // Ocultar placeholder y mostrar cámara
        document.getElementById('boxPlaceholder').classList.add('hidden');
        document.getElementById('cameraSimulation').classList.remove('hidden');
        
        // Deshabilitar botón durante el proceso
        document.getElementById('analyzeBtn').disabled = true;
        document.getElementById('analyzeBtn').classList.add('opacity-50');

        // Capturar todas las fotos necesarias
        for (let i = 0; i < this.currentOPData.photosNeeded; i++) {
            this.currentPhotoIndex = i + 1;
            await this.captureAndAnalyzePhoto(i + 1);
            
            if (i < this.currentOPData.photosNeeded - 1) {
                await this.delay(1000); // Pausa entre fotos
            }
        }

        // Procesar resultados finales
        await this.processAnalysisResults();
    }

    async captureAndAnalyzePhoto(photoNumber) {
        // Actualizar información de foto actual
        const currentPhotoInfo = document.getElementById('currentPhotoInfo');
        if (currentPhotoInfo) {
            currentPhotoInfo.textContent = `Capturando Foto ${photoNumber} de ${this.currentOPData.photosNeeded}...`;
        }

        // Actualizar progreso
        this.updatePhotoProgress(photoNumber - 1, this.currentOPData.photosNeeded);

        // Simular captura de foto
        await this.simulatePhotoCapture(photoNumber);
        
        // Simular análisis de IA
        const detectedPieces = await this.simulateAIAnalysis(photoNumber);
        this.detectedPiecesPerPhoto.push(detectedPieces);

        // Actualizar progreso completo
        this.updatePhotoProgress(photoNumber, this.currentOPData.photosNeeded);
    }

    async simulatePhotoCapture(photoNumber) {
        const simulatedPhoto = document.getElementById('simulatedPhoto');
        const photoDescription = document.getElementById('photoDescription');

        if (simulatedPhoto && photoDescription) {
            simulatedPhoto.textContent = '📸';
            photoDescription.textContent = 'Capturando imagen...';
        }

        await this.delay(800);

        // Simular imagen capturada
        if (simulatedPhoto && photoDescription) {
            simulatedPhoto.textContent = '🖼️';
            photoDescription.textContent = `Foto ${photoNumber} capturada - Iniciando análisis...`;
        }
    }

    async simulateAIAnalysis(photoNumber) {
        const aiAnalysis = document.getElementById('aiAnalysis');
        
        const analysisSteps = [
            '🔍 Procesando imagen...',
            '🤖 Aplicando modelo de IA...',
            '🔢 Contando piezas detectadas...',
            '✅ Análisis completado'
        ];

        for (let i = 0; i < analysisSteps.length; i++) {
            if (aiAnalysis) {
                aiAnalysis.innerHTML = `<div class="analysis-step animate-pulse">${analysisSteps[i]}</div>`;
            }
            await this.delay(600);
        }

        // Calcular piezas detectadas para esta foto
        const expectedPiecesThisPhoto = Math.min(10, this.currentOPData.expectedPieces - ((photoNumber - 1) * 10));
        let detectedPieces;

        console.log(`Foto ${photoNumber}: expectedPiecesThisPhoto = ${expectedPiecesThisPhoto}, status = ${this.currentOPData.status}`);

        if (this.currentOPData.status === 'correct') {
            detectedPieces = expectedPiecesThisPhoto;
        } else {
            // Para casos incorrectos, simular error realista
            if (photoNumber === this.currentOPData.photosNeeded) {
                // En la última foto es donde está el error
                const totalError = this.currentOPData.expectedPieces - this.currentOPData.actualPieces;
                detectedPieces = Math.max(0, expectedPiecesThisPhoto - totalError);
                console.log(`Última foto con error: totalError = ${totalError}, detectedPieces = ${detectedPieces}`);
            } else {
                detectedPieces = expectedPiecesThisPhoto;
            }
        }

        // Asegurar que no sea negativo
        detectedPieces = Math.max(0, detectedPieces);

        // Mostrar resultado del análisis
        if (aiAnalysis) {
            aiAnalysis.innerHTML = `
                <div class="analysis-step text-tempel-blue font-semibold">
                    🎯 Piezas detectadas en foto ${photoNumber}: ${detectedPieces}
                </div>
            `;
        }

        return detectedPieces;
    }

    async processAnalysisResults() {
        this.currentPhase = 'analyzing';
        
        // Calcular total de piezas detectadas
        const totalDetected = this.detectedPiecesPerPhoto.reduce((sum, pieces) => sum + pieces, 0);
        const expected = this.currentOPData.expectedPieces;
        
        // Ocultar simulación de cámara
        document.getElementById('cameraSimulation').classList.add('hidden');
        
        // Mostrar resultado
        await this.delay(500);
        this.displayVerificationResult(totalDetected, expected);
    }

    displayVerificationResult(detected, expected) {
        console.log(`Resultado: detected = ${detected}, expected = ${expected}, OP = ${this.currentOPData.op}`);
        
        const resultDiv = document.getElementById('result');
        const iconDiv = document.getElementById('resultIcon');
        const textDiv = document.getElementById('resultText');
        const detailsDiv = document.getElementById('resultDetails');
        const errorVerification = document.getElementById('errorVerification');

        if (detected === expected) {
            // Resultado correcto
            iconDiv.innerHTML = '<i class="fas fa-check-circle text-tempel-success"></i>';
            iconDiv.className = 'text-6xl mb-4 animate-bounce';
            textDiv.innerHTML = '<span class="text-tempel-success">✅ VERIFICACIÓN EXITOSA</span>';
            detailsDiv.innerHTML = `
                <div class="text-sm space-y-2">
                    <p><strong>OP:</strong> ${this.currentOPData.op}</p>
                    <p><strong>Piezas esperadas:</strong> ${expected}</p>
                    <p><strong>Piezas detectadas:</strong> ${detected}</p>
                    <p><strong>Fotos analizadas:</strong> ${this.currentOPData.photosNeeded}</p>
                    <div class="mt-3 p-3 bg-green-50 border border-green-200 rounded-lg">
                        <div class="flex items-center text-tempel-success">
                            <i class="fas fa-robot mr-2"></i>
                            <span class="font-semibold">IA funcionó correctamente</span>
                        </div>
                        <p class="text-sm text-green-700 mt-1">
                            El modelo detectó exactamente la cantidad correcta de piezas.
                        </p>
                    </div>
                </div>
            `;
            errorVerification.classList.add('hidden');
            
            // Agregar a historial como aprobado
            this.addToHistory({
                id: this.currentOPData.op,
                timestamp: new Date(),
                status: 'approved',
                expectedPieces: expected,
                detectedPieces: detected,
                photosAnalyzed: this.currentOPData.photosNeeded,
                issues: []
            });

            // Auto-continuar después de 2 segundos si es correcto
            setTimeout(() => {
                this.completeVerification();
            }, 2000);
            
        } else {
            // Discrepancia detectada
            iconDiv.innerHTML = '<i class="fas fa-exclamation-triangle text-tempel-warning"></i>';
            iconDiv.className = 'text-6xl mb-4 animate-pulse';
            textDiv.innerHTML = '<span class="text-tempel-warning">⚠️ DISCREPANCIA DETECTADA</span>';
            detailsDiv.innerHTML = `
                <div class="text-sm space-y-2">
                    <p><strong>OP:</strong> ${this.currentOPData.op}</p>
                    <p><strong>Piezas esperadas:</strong> ${expected}</p>
                    <p><strong>Piezas detectadas:</strong> ${detected}</p>
                    <p><strong>Diferencia:</strong> <span class="text-tempel-error font-bold">${Math.abs(expected - detected)} piezas ${expected > detected ? 'faltantes' : 'extra'}</span></p>
                    <p><strong>Fotos analizadas:</strong> ${this.currentOPData.photosNeeded}</p>
                    
                    <div class="mt-4 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                        <div class="flex items-center text-yellow-800 mb-2">
                            <i class="fas fa-question-circle mr-2"></i>
                            <span class="font-semibold">¿El conteo manual coincide con el resultado de la IA?</span>
                        </div>
                        <p class="text-sm text-yellow-700 mb-3">
                            Por favor verifica físicamente las piezas y confirma:
                        </p>
                        <div class="text-sm text-gray-600">
                            <p><strong>• Si la IA está correcta:</strong> Había un error en el empaque (${detected} piezas reales)</p>
                            <p><strong>• Si la IA está incorrecta:</strong> Las fotos se enviarán para reentrenamiento del modelo</p>
                        </div>
                    </div>
                </div>
            `;
            errorVerification.classList.remove('hidden');
            
            // Para demo: simular respuesta automática después de unos segundos
            // En la segunda caja (índice 1), simular que el operador confirma que la IA está correcta
            // En la tercera caja (índice 2), simular que es error del sistema  
            if (this.currentSimulationIndex === 1) {
                setTimeout(() => {
                    this.showNotification('Simulando: Operador confirma que IA está correcta...', 'info');
                    setTimeout(() => {
                        this.handleOperatorError();
                    }, 1000);
                }, 3000);
            } else if (this.currentSimulationIndex === 2) {
                setTimeout(() => {
                    this.showNotification('Simulando: Reportando error del sistema para reentrenamiento...', 'info');
                    setTimeout(() => {
                        this.handleSystemError();
                    }, 1000);
                }, 3000);
            }
        }

        resultDiv.classList.remove('hidden');
        resultDiv.classList.add('animate-fade-in');
        
        this.currentPhase = 'awaiting_verification';
    }

    handleOperatorError() {
        console.log('handleOperatorError llamada por el usuario');
        
        // El operador acepta que la IA tenía razón (había realmente una discrepancia en el empaque)
        const detected = this.detectedPiecesPerPhoto.reduce((sum, pieces) => sum + pieces, 0);
        
        this.showNotification(`IA confirmada correcta. Había ${detected} piezas reales en el empaque.`, 'success');
        
        // Agregar a historial como error del empaque (pero sistema funcionó correctamente)
        this.addToHistory({
            id: this.currentOPData.op,
            timestamp: new Date(),
            status: 'package_error_confirmed',
            expectedPieces: this.currentOPData.expectedPieces,
            detectedPieces: detected,
            photosAnalyzed: this.currentOPData.photosNeeded,
            issues: [`Error en empaque confirmado - Tenía ${detected} piezas en lugar de ${this.currentOPData.expectedPieces}`]
        });
        
        // Mostrar mensaje educativo
        setTimeout(() => {
            this.showNotification('La IA ayudó a detectar un error en el empaque. Sistema funcionando correctamente.', 'info');
        }, 2000);
        
        this.completeVerification();
    }

    handleSystemError() {
        console.log('handleSystemError llamada por el usuario');
        
        // Error del sistema - enviar para reentrenamiento
        const detected = this.detectedPiecesPerPhoto.reduce((sum, pieces) => sum + pieces, 0);
        
        this.showNotification('Enviando fotos para reentrenamiento del modelo de IA...', 'info');
        
        // Agregar a historial como error del sistema
        this.addToHistory({
            id: this.currentOPData.op,
            timestamp: new Date(),
            status: 'system_error_reported',
            expectedPieces: this.currentOPData.expectedPieces,
            detectedPieces: detected,
            photosAnalyzed: this.currentOPData.photosNeeded,
            issues: ['Error del sistema reportado - Fotos enviadas para reentrenamiento']
        });
        
        // Simular envío a carpeta de reentrenamiento
        setTimeout(() => {
            this.showNotification(`✅ ${this.currentOPData.photosNeeded} fotos guardadas en /reentrenamiento/${this.currentOPData.op}/`, 'success');
        }, 1500);
        
        // Mostrar mensaje educativo sobre reentrenamiento
        setTimeout(() => {
            this.showNotification('Las fotos ayudarán a mejorar la precisión del modelo de IA. ¡Gracias por el feedback!', 'info');
        }, 4000);
        
        this.completeVerification();
    }

    completeVerification() {
        // Prevenir llamadas múltiples
        if (this.currentPhase === 'completed') {
            console.log('completeVerification ya fue llamada, ignorando...');
            return;
        }
        
        console.log(`Completando verificación. currentSimulationIndex antes: ${this.currentSimulationIndex}`);
        
        this.currentPhase = 'completed';
        document.getElementById('errorVerification').classList.add('hidden');
        this.updateStats();
        this.currentSimulationIndex++;
        
        console.log(`currentSimulationIndex después: ${this.currentSimulationIndex}, total simulaciones: ${this.simulationSequence.length}`);
        
        // Mostrar información sobre la próxima caja
        if (this.currentSimulationIndex < this.simulationSequence.length) {
            const nextBox = this.simulationSequence[this.currentSimulationIndex];
            this.showNotification(`Próxima caja: ${nextBox.op} con ${nextBox.expectedPieces} piezas`, 'info');
            console.log(`Próxima caja configurada: ${nextBox.op}`);
        } else {
            console.log('Se completaron todas las simulaciones');
        }
        
        // Mostrar botón de continuar en lugar de reset
        this.showContinueButton();
    }

    showContinueButton() {
        console.log(`showContinueButton llamada. currentSimulationIndex: ${this.currentSimulationIndex}`);
        
        const resetBtn = document.getElementById('resetBtn');
        if (resetBtn) {
            const isLastSimulation = this.currentSimulationIndex >= this.simulationSequence.length;
            console.log(`isLastSimulation: ${isLastSimulation}`);
            
            if (isLastSimulation) {
                // Al final del ciclo, automáticamente reiniciar después de un momento
                this.showNotification('Ciclo completo. Reiniciando automáticamente...', 'info');
                setTimeout(() => {
                    this.currentSimulationIndex = 0;
                    this.proceedToNextBox();
                }, 2000);
                return;
            }
            
            resetBtn.innerHTML = `
                <i class="fas fa-arrow-right mr-2"></i>
                Escanear Siguiente Caja
            `;
            resetBtn.classList.remove('hidden');
            resetBtn.classList.remove('opacity-50');
            resetBtn.disabled = false;
            
            // Limpiar cualquier event listener anterior
            resetBtn.onclick = null;
            
            // Cambiar el comportamiento del botón
            resetBtn.onclick = (e) => {
                e.preventDefault();
                console.log(`Botón presionado. Procediendo a siguiente caja`);
                this.proceedToNextBox();
            };
        } else {
            console.log('resetBtn no encontrado');
        }
    }

    proceedToNextBox() {
        console.log(`proceedToNextBox llamada. currentSimulationIndex: ${this.currentSimulationIndex}`);
        
        // Si estamos reiniciando desde el final, ajustar el índice
        if (this.currentSimulationIndex >= this.simulationSequence.length) {
            this.currentSimulationIndex = 0;
            this.showNotification('Reiniciando ciclo con la primera caja...', 'info');
        }
        
        if (this.currentSimulationIndex < this.simulationSequence.length) {
            const nextBox = this.simulationSequence[this.currentSimulationIndex];
            this.showNotification(`Preparando escaneo de la caja ${nextBox.op}...`, 'info');
            console.log(`Preparando siguiente caja: ${nextBox.op}`);
        }
        
        // Resetear la interfaz primero
        this.resetInterface();
        
        // Después de un pequeño delay, automáticamente iniciar el escaneo de la siguiente caja
        setTimeout(() => {
            console.log('Iniciando scanOPLabel después del delay');
            this.scanOPLabel();
        }, 800);
    }

    resetInterface() {
        console.log(`resetInterface llamada. currentSimulationIndex: ${this.currentSimulationIndex}`);

        this.currentPhase = 'waiting';
        this.currentPhotoIndex = 0;
        this.detectedPiecesPerPhoto = [];
        this.currentOPData = null;
        
        // Resetear UI
        document.getElementById('opInfo').classList.add('hidden');
        document.getElementById('photoProgress').classList.add('hidden');
        document.getElementById('result').classList.add('hidden');
        document.getElementById('cameraSimulation').classList.add('hidden');
        document.getElementById('errorVerification').classList.add('hidden');
        
        // Mostrar placeholder
        document.getElementById('boxPlaceholder').classList.remove('hidden');
        
        // Restaurar botones al estado inicial
        document.getElementById('scanBtn').style.display = 'inline-flex';
        document.getElementById('analyzeBtn').classList.add('hidden');
        document.getElementById('analyzeBtn').disabled = false;
        document.getElementById('analyzeBtn').classList.remove('opacity-50');
        
        // Restaurar el botón de reset
        const resetBtn = document.getElementById('resetBtn');
        if (resetBtn) {
            resetBtn.innerHTML = `
                <i class="fas fa-redo mr-2"></i>
                Reiniciar
            `;
            resetBtn.classList.add('hidden');
            resetBtn.onclick = null; // Limpiar el onclick personalizado
        }

        // Mostrar información de la próxima caja a escanear o estado general
        if (this.currentSimulationIndex < this.simulationSequence.length) {
            const nextBox = this.simulationSequence[this.currentSimulationIndex];
            this.updateSystemStatus(`Sistema Listo - Próxima caja: ${nextBox.op} (${nextBox.expectedPieces} piezas)`, 'ready');
        } else {
            this.updateSystemStatus('Sistema Listo - Esperando Escaneo de Etiqueta', 'ready');
        }
    }

    updatePhotoProgress(current, total) {
        const photoCounter = document.getElementById('photoCounter');
        const photoProgressBar = document.getElementById('photoProgressBar');

        if (photoCounter && photoProgressBar) {
            photoCounter.textContent = `${current} / ${total}`;
            const percentage = (current / total) * 100;
            photoProgressBar.style.width = `${percentage}%`;
        }
    }

    updateSystemStatus(message, type) {
        const systemStatus = document.getElementById('systemStatus');
        if (!systemStatus) return;

        const statusClasses = {
            'ready': 'bg-tempel-success bg-opacity-10 text-tempel-success',
            'scanning': 'bg-tempel-blue bg-opacity-10 text-tempel-blue',
            'processing': 'bg-tempel-warning bg-opacity-10 text-tempel-warning'
        };

        // Limpiar clases anteriores
        systemStatus.className = 'inline-flex items-center px-4 py-2 rounded-lg mb-6 ' + (statusClasses[type] || statusClasses['ready']);
        
        const icon = type === 'scanning' ? 'fa-qrcode' : 
                    type === 'processing' ? 'fa-cog fa-spin' : 'fa-check-circle';
        
        systemStatus.innerHTML = `
            <i class="fas ${icon} mr-2"></i>
            <span class="font-semibold">${message}</span>
        `;
    }

    // ============ FUNCIONES ORIGINALES MODIFICADAS ============

    startAnalysis() {
        // Esta función ahora está reemplazada por startPhotoCapture()
        // Se mantiene para compatibilidad con el código existente
        console.log('startAnalysis() llamada - redirigiendo a startPhotoCapture()');
        this.startPhotoCapture();
    }

    toggleSidebar() {
        const sidebar = document.getElementById('sidebar');
        const overlay = document.getElementById('sidebarOverlay');
        
        if (sidebar && overlay) {
            if (sidebar.classList.contains('-translate-x-full')) {
                sidebar.classList.remove('-translate-x-full');
                overlay.classList.remove('hidden');
                // Agregar efecto de aparición suave
                sidebar.style.transform = 'translateX(-100%)';
                setTimeout(() => {
                    sidebar.style.transform = 'translateX(0)';
                }, 10);
            } else {
                sidebar.classList.add('-translate-x-full');
                overlay.classList.add('hidden');
            }
        }
    }

    closeSidebar() {
        const sidebar = document.getElementById('sidebar');
        const overlay = document.getElementById('sidebarOverlay');
        
        if (sidebar && overlay && window.innerWidth < 1024) {
            sidebar.classList.add('-translate-x-full');
            overlay.classList.add('hidden');
            
            // Cerrar también submenus abiertos
            const adminSubmenu = document.getElementById('adminSubmenu');
            const adminChevron = document.getElementById('adminChevron');
            if (adminSubmenu && adminChevron) {
                adminSubmenu.classList.add('hidden');
                adminChevron.classList.remove('rotate-90');
            }
        }
    }

    loadInitialData() {
        // Cargar datos simulados del historial
        const sampleHistory = [
            {
                id: 'TPL-2024-001',
                timestamp: new Date(Date.now() - 3600000),
                status: 'approved',
                dimensions: { length: 30.2, width: 25.1, height: 15.3 },
                weight: 2.45,
                issues: []
            },
            {
                id: 'TPL-2024-002',
                timestamp: new Date(Date.now() - 7200000),
                status: 'alert',
                dimensions: { length: 31.8, width: 25.0, height: 15.1 },
                weight: 2.67,
                issues: ['Dimensiones fuera de rango', 'Peso excesivo']
            }
        ];

        // Solo cargar si no hay historial previo
        if (this.history.length === 0) {
            this.history = sampleHistory;
            this.updateHistoryDisplay();
            this.updateStats();
        }
    }

    async startAnalysis() {
        if (this.isAnalyzing) return;

        this.isAnalyzing = true;
        
        // Ocultar elementos y mostrar animación
        document.getElementById('boxPlaceholder').classList.add('hidden');
        document.getElementById('result').classList.add('hidden');
        document.getElementById('analysisAnimation').classList.remove('hidden');
        document.getElementById('analyzeBtn').disabled = true;
        document.getElementById('analyzeBtn').classList.add('opacity-50', 'cursor-not-allowed');

        // Simular proceso de análisis
        await this.simulateAnalysisProcess();

        // Generar resultado aleatorio
        const result = this.generateAnalysisResult();

        // Mostrar resultado
        this.displayResult(result);

        // Agregar al historial
        this.addToHistory(result);

        // Actualizar estadísticas
        this.updateStats();

        // Actualizar interfaz
        this.showResetButton();
    }

    async simulateAnalysisProcess() {
        const steps = [
            'Verificando dimensiones...',
            'Analizando peso...',
            'Revisando etiquetas...',
            'Verificando integridad...',
            'Comparando con estándares...',
            'Generando reporte...'
        ];

        const progressBar = document.getElementById('progressBar');
        const stepsDiv = document.getElementById('analysisSteps');

        for (let i = 0; i < steps.length; i++) {
            // Actualizar paso actual
            stepsDiv.innerHTML = `<div class="step animate-pulse">${steps[i]}</div>`;
            
            // Actualizar barra de progreso
            const progress = ((i + 1) / steps.length) * 100;
            progressBar.style.width = `${progress}%`;
            
            // Esperar un tiempo aleatorio entre 800ms y 1500ms
            await this.delay(800 + Math.random() * 700);
        }

        // Paso final
        stepsDiv.innerHTML = '<div class="step text-tempel-success">Análisis completado</div>';
        await this.delay(500);
    }

    generateAnalysisResult() {
        const now = new Date();
        const id = `TPL-${now.getFullYear()}-${String(this.stats.total + 1).padStart(3, '0')}`;
        
        // 70% probabilidad de aprobado, 30% de alerta
        const isApproved = Math.random() > 0.3;
        
        // Generar dimensiones aleatorias (en cm)
        const dimensions = {
            length: (28 + Math.random() * 6).toFixed(1),
            width: (23 + Math.random() * 4).toFixed(1),
            height: (14 + Math.random() * 3).toFixed(1)
        };

        // Generar peso aleatorio (en kg)
        const weight = (2 + Math.random() * 1.5).toFixed(2);

        const result = {
            id,
            timestamp: now,
            status: isApproved ? 'approved' : 'alert',
            dimensions,
            weight,
            issues: isApproved ? [] : this.generateRandomIssues()
        };

        return result;
    }

    generateRandomIssues() {
        const possibleIssues = [
            'Dimensiones fuera de rango',
            'Peso excesivo',
            'Etiqueta mal posicionada',
            'Código de barras ilegible',
            'Empaque dañado',
            'Contenido insuficiente'
        ];

        const numIssues = 1 + Math.floor(Math.random() * 2); // 1-2 problemas
        const issues = [];
        
        while (issues.length < numIssues) {
            const issue = possibleIssues[Math.floor(Math.random() * possibleIssues.length)];
            if (!issues.includes(issue)) {
                issues.push(issue);
            }
        }

        return issues;
    }

    displayResult(result) {
        // Ocultar animación
        document.getElementById('analysisAnimation').classList.add('hidden');
        
        // Mostrar resultado
        const resultDiv = document.getElementById('result');
        const iconDiv = document.getElementById('resultIcon');
        const textDiv = document.getElementById('resultText');
        const detailsDiv = document.getElementById('resultDetails');

        if (result.status === 'approved') {
            iconDiv.innerHTML = '<i class="fas fa-check-circle text-tempel-success"></i>';
            iconDiv.className = 'text-6xl mb-4 animate-bounce';
            textDiv.innerHTML = '<span class="text-tempel-success">APROBADO</span>';
            detailsDiv.innerHTML = `
                <div class="text-sm space-y-1">
                    <p><strong>ID:</strong> ${result.id}</p>
                    <p><strong>Dimensiones:</strong> ${result.dimensions.length} x ${result.dimensions.width} x ${result.dimensions.height} cm</p>
                    <p><strong>Peso:</strong> ${result.weight} kg</p>
                </div>
            `;
        } else {
            iconDiv.innerHTML = '<i class="fas fa-exclamation-triangle text-tempel-warning"></i>';
            iconDiv.className = 'text-6xl mb-4 animate-pulse';
            textDiv.innerHTML = '<span class="text-tempel-warning">ALERTA</span>';
            detailsDiv.innerHTML = `
                <div class="text-sm space-y-1">
                    <p><strong>ID:</strong> ${result.id}</p>
                    <p><strong>Problemas detectados:</strong></p>
                    <ul class="list-disc list-inside ml-4 text-tempel-error">
                        ${result.issues.map(issue => `<li>${issue}</li>`).join('')}
                    </ul>
                </div>
            `;
        }

        resultDiv.classList.remove('hidden');
        resultDiv.classList.add('animate-fade-in');
    }

    addToHistory(result) {
        this.history.unshift(result);
        
        // Mantener solo los últimos 50 registros
        if (this.history.length > 50) {
            this.history = this.history.slice(0, 50);
        }

        this.updateHistoryDisplay();
    }

    updateHistoryDisplay() {
        const historyDiv = document.getElementById('recentHistory');
        
        if (this.history.length === 0) {
            historyDiv.innerHTML = `
                <div class="text-center text-tempel-gray py-8">
                    <i class="fas fa-inbox text-4xl mb-4"></i>
                    <p>No hay registros aún</p>
                </div>
            `;
            return;
        }

        const historyHTML = this.history.slice(0, 10).map(item => {
            const statusColor = item.status === 'approved' ? 'tempel-success' : 'tempel-warning';
            const statusIcon = item.status === 'approved' ? 'check-circle' : 'exclamation-triangle';
            const timeAgo = this.getTimeAgo(item.timestamp);

            return `
                <div class="border border-gray-200 rounded-lg p-3 hover:bg-tempel-gray-light cursor-pointer transition-colors history-item" 
                     data-id="${item.id}">
                    <div class="flex items-center justify-between">
                        <div class="flex items-center">
                            <i class="fas fa-${statusIcon} text-${statusColor} mr-3"></i>
                            <div>
                                <p class="font-semibold text-sm text-tempel-blue-dark">${item.id}</p>
                                <p class="text-xs text-tempel-gray">${timeAgo}</p>
                            </div>
                        </div>
                        <div class="text-right">
                            <span class="inline-block px-2 py-1 bg-${statusColor} bg-opacity-20 text-${statusColor} text-xs rounded-full">
                                ${item.status === 'approved' ? 'Aprobado' : 'Alerta'}
                            </span>
                        </div>
                    </div>
                </div>
            `;
        }).join('');

        historyDiv.innerHTML = historyHTML;

        // Agregar event listeners para los elementos del historial
        document.querySelectorAll('.history-item').forEach(item => {
            item.addEventListener('click', () => {
                const id = item.dataset.id;
                const record = this.history.find(h => h.id === id);
                this.showDetailsModal(record);
            });
        });
    }

    updateStats() {
        this.stats.approved = this.history.filter(h => h.status === 'approved').length;
        this.stats.alerts = this.history.filter(h => h.status === 'alert').length;
        this.stats.total = this.history.length;

        document.getElementById('approvedCount').textContent = this.stats.approved;
        document.getElementById('alertCount').textContent = this.stats.alerts;
        document.getElementById('totalCount').textContent = this.stats.total;
    }

    showResetButton() {
        document.getElementById('analyzeBtn').classList.add('hidden');
        document.getElementById('resetBtn').classList.remove('hidden');
    }

    resetInterface() {
        this.isAnalyzing = false;
        
        // Ocultar elementos de resultado y animación
        document.getElementById('result').classList.add('hidden');
        document.getElementById('analysisAnimation').classList.add('hidden');
        
        // Mostrar placeholder
        document.getElementById('boxPlaceholder').classList.remove('hidden');
        
        // Restaurar botón de análisis
        document.getElementById('analyzeBtn').disabled = false;
        document.getElementById('analyzeBtn').classList.remove('opacity-50', 'cursor-not-allowed', 'hidden');
        document.getElementById('resetBtn').classList.add('hidden');

        // Resetear barra de progreso
        document.getElementById('progressBar').style.width = '0%';
    }

    showDetailsModal(record) {
        const modal = document.getElementById('detailsModal');
        const content = document.getElementById('modalContent');

        const statusColor = record.status === 'approved' ? 'tempel-success' : 'tempel-warning';
        const statusText = record.status === 'approved' ? 'Aprobado' : 'Alerta';

        content.innerHTML = `
            <div class="space-y-4">
                <div class="text-center">
                    <span class="inline-block px-4 py-2 bg-${statusColor} bg-opacity-20 text-${statusColor} rounded-lg font-semibold">
                        ${statusText}
                    </span>
                </div>
                
                <div class="grid grid-cols-2 gap-4">
                    <div>
                        <label class="block text-sm font-semibold text-tempel-gray mb-1">ID de Caja</label>
                        <p class="text-tempel-blue-dark">${record.id}</p>
                    </div>
                    <div>
                        <label class="block text-sm font-semibold text-tempel-gray mb-1">Fecha/Hora</label>
                        <p class="text-tempel-blue-dark">${record.timestamp.toLocaleString()}</p>
                    </div>
                </div>

                <div class="grid grid-cols-2 gap-4">
                    <div>
                        <label class="block text-sm font-semibold text-tempel-gray mb-1">Dimensiones (cm)</label>
                        <p class="text-tempel-blue-dark">${record.dimensions.length} x ${record.dimensions.width} x ${record.dimensions.height}</p>
                    </div>
                    <div>
                        <label class="block text-sm font-semibold text-tempel-gray mb-1">Peso (kg)</label>
                        <p class="text-tempel-blue-dark">${record.weight}</p>
                    </div>
                </div>

                ${record.issues.length > 0 ? `
                    <div>
                        <label class="block text-sm font-semibold text-tempel-gray mb-2">Problemas Detectados</label>
                        <ul class="space-y-1">
                            ${record.issues.map(issue => `
                                <li class="flex items-center text-tempel-error">
                                    <i class="fas fa-exclamation-triangle mr-2"></i>
                                    ${issue}
                                </li>
                            `).join('')}
                        </ul>
                    </div>
                ` : ''}

                <div class="pt-4 border-t">
                    <button class="w-full bg-tempel-blue text-white py-2 px-4 rounded-lg hover:bg-tempel-blue-dark transition-colors">
                        <i class="fas fa-download mr-2"></i>
                        Descargar Reporte
                    </button>
                </div>
            </div>
        `;

        modal.classList.remove('hidden');
        modal.classList.add('flex');
    }

    closeModal() {
        const modal = document.getElementById('detailsModal');
        modal.classList.add('hidden');
        modal.classList.remove('flex');
    }

    openFilePreview(fileItem) {
        const fileName = fileItem.querySelector('span').textContent;
        
        // Simular apertura de archivo
        const fileTypes = {
            '.jpg': 'Vista previa de imagen',
            '.pdf': 'Vista previa de PDF',
            '.txt': 'Vista previa de texto'
        };

        const extension = fileName.substring(fileName.lastIndexOf('.'));
        const preview = fileTypes[extension] || 'Vista previa del archivo';

        // Mostrar notificación simulada
        this.showNotification(`Abriendo: ${fileName}`, 'info');
    }

    showNotification(message, type = 'info') {
        // Crear notificación temporal
        const notification = document.createElement('div');
        notification.className = `fixed top-4 right-4 bg-white border-l-4 border-tempel-blue shadow-lg rounded-lg p-4 z-50 transition-all duration-300 transform translate-x-full`;
        
        notification.innerHTML = `
            <div class="flex items-center">
                <i class="fas fa-info-circle text-tempel-blue mr-3"></i>
                <span class="text-tempel-blue-dark">${message}</span>
            </div>
        `;

        document.body.appendChild(notification);

        // Animar entrada
        setTimeout(() => {
            notification.classList.remove('translate-x-full');
        }, 100);

        // Remover después de 3 segundos
        setTimeout(() => {
            notification.classList.add('translate-x-full');
            setTimeout(() => {
                document.body.removeChild(notification);
            }, 300);
        }, 3000);
    }

    getTimeAgo(date) {
        const now = new Date();
        const diff = now - date;
        const minutes = Math.floor(diff / 60000);
        const hours = Math.floor(minutes / 60);
        const days = Math.floor(hours / 24);

        if (days > 0) return `${days}d`;
        if (hours > 0) return `${hours}h`;
        if (minutes > 0) return `${minutes}m`;
        return 'Ahora';
    }

    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    // ============ SISTEMA DE EVIDENCIAS ============

    loadEvidenceSection() {
        this.buildFolderTree();
        this.applyFilters();
    }

    generateAllFiles() {
        this.currentFiles = [];
        
        if (!this.evidenceData?.historicalData?.years) return;

        Object.entries(this.evidenceData.historicalData.years).forEach(([year, yearData]) => {
            if (yearData.months) {
                Object.entries(yearData.months).forEach(([month, monthData]) => {
                    if (monthData.ops) {
                        monthData.ops.forEach(opNumber => {
                            const files = this.generateFilesForOP(opNumber, year, month);
                            this.currentFiles.push(...files);
                        });
                    }
                });
            }
        });

        // Ordenar por fecha descendente
        this.currentFiles.sort((a, b) => new Date(b.date) - new Date(a.date));
    }

    generateFilesForOP(opNumber, year, month) {
        const files = [];
        const baseDate = this.generateRandomDateInMonth(parseInt(year), parseInt(month));
        const status = Math.random() > 0.075 ? 'approved' : 'alert'; // 92.5% aprobado
        
        // Generar archivos estándar para cada OP
        this.evidenceData.sampleFiles.standardFiles.forEach((fileTemplate, index) => {
            const extension = fileTemplate.suffix.split('.').pop();
            const fileType = this.evidenceData.sampleFiles.fileTypes.find(ft => ft.extension === extension);
            
            if (fileType) {
                const file = {
                    name: `${opNumber}${fileTemplate.suffix}`,
                    opNumber: opNumber,
                    year: year,
                    month: month.padStart(2, '0'),
                    extension: extension,
                    date: new Date(baseDate.getTime() + (index * 30000)), // 30 segundos entre archivos
                    size: this.getRandomSize(fileType),
                    status: status,
                    icon: fileType.icon,
                    color: fileType.color,
                    path: `/evidencias/${year}/${month.padStart(2, '0')}/${opNumber}${fileTemplate.suffix}`
                };
                files.push(file);
            }
        });

        return files;
    }

    generateRandomDateInMonth(year, month) {
        const daysInMonth = new Date(year, month, 0).getDate();
        const randomDay = Math.floor(Math.random() * daysInMonth) + 1;
        const randomHour = Math.floor(Math.random() * 24);
        const randomMinute = Math.floor(Math.random() * 60);
        
        return new Date(year, month - 1, randomDay, randomHour, randomMinute);
    }

    getRandomSize(fileType) {
        const sizes = {
            'jpg': ['1.2 MB', '1.5 MB', '0.8 MB', '2.1 MB', '1.8 MB', '0.9 MB', '1.3 MB', '1.7 MB'],
            'pdf': ['245 KB', '312 KB', '189 KB', '456 KB', '278 KB', '198 KB', '334 KB', '267 KB'],
            'txt': ['12 KB', '8 KB', '15 KB', '22 KB', '18 KB', '9 KB', '11 KB', '14 KB']
        };
        
        const fileSizes = sizes[fileType.extension] || ['1.0 MB'];
        return fileSizes[Math.floor(Math.random() * fileSizes.length)];
    }

    buildFolderTree() {
        const folderTree = document.getElementById('folderTree');
        if (!folderTree) return;

        let treeHTML = '';
        
        // Carpeta raíz
        treeHTML += `
            <div class="folder-tree-item" data-path="/evidencias">
                <i class="fas fa-home mr-2 text-tempel-blue"></i>
                <span class="font-semibold">Evidencias</span>
            </div>
        `;

        // Años
        if (this.evidenceData?.historicalData?.years) {
            Object.keys(this.evidenceData.historicalData.years)
                .sort((a, b) => b - a)
                .forEach(year => {
                    const yearData = this.evidenceData.historicalData.years[year];
                    treeHTML += `
                        <div class="ml-4">
                            <div class="folder-tree-item" data-path="/evidencias/${year}" data-year="${year}">
                                <i class="fas fa-chevron-right folder-icon mr-2 text-tempel-gray"></i>
                                <i class="fas fa-folder mr-2 text-tempel-blue"></i>
                                <span>${year}</span>
                                <span class="text-xs text-tempel-gray ml-2">(${yearData.totalOPs} OPs)</span>
                            </div>
                            <div class="folder-contents hidden ml-4">
                    `;

                    // Meses para el año
                    if (yearData.months) {
                        Object.keys(yearData.months)
                            .sort((a, b) => b - a)
                            .forEach(month => {
                                const monthData = yearData.months[month];
                                const monthName = this.getMonthName(month);
                                treeHTML += `
                                    <div class="folder-tree-item" data-path="/evidencias/${year}/${month}" data-year="${year}" data-month="${month}">
                                        <i class="fas fa-folder mr-2 text-tempel-blue"></i>
                                        <span>${monthName}</span>
                                        <span class="text-xs text-tempel-gray ml-2">(${monthData.ops?.length || 0} OPs)</span>
                                    </div>
                                `;
                            });
                    }

                    treeHTML += `
                            </div>
                        </div>
                    `;
                });
        }

        folderTree.innerHTML = treeHTML;

        // Event listeners para el árbol de carpetas
        folderTree.addEventListener('click', (e) => {
            const treeItem = e.target.closest('.folder-tree-item');
            if (treeItem) {
                this.selectFolderTreeItem(treeItem);
            }
        });
    }

    getMonthName(monthNumber) {
        const months = [
            'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
            'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
        ];
        return months[parseInt(monthNumber) - 1] || monthNumber;
    }

    selectFolderTreeItem(treeItem) {
        // Remover selección previa
        document.querySelectorAll('.folder-tree-item').forEach(item => {
            item.classList.remove('selected');
        });

        // Seleccionar nuevo item
        treeItem.classList.add('selected');

        // Expandir/colapsar si tiene contenido
        const contents = treeItem.parentElement.querySelector('.folder-contents');
        if (contents) {
            const icon = treeItem.querySelector('.folder-icon');
            if (contents.classList.contains('hidden')) {
                contents.classList.remove('hidden');
                if (icon) icon.classList.add('expanded');
            } else {
                contents.classList.add('hidden');
                if (icon) icon.classList.remove('expanded');
            }
        }

        // Actualizar filtros basados en la selección
        this.selectedFolder = treeItem.dataset;
        this.updateBreadcrumb();
        this.applyFilters();
    }

    updateBreadcrumb() {
        const breadcrumb = document.getElementById('breadcrumb');
        if (!breadcrumb) return;

        let breadcrumbHTML = '/ evidencias';
        
        if (this.selectedFolder?.year) {
            breadcrumbHTML += ` / ${this.selectedFolder.year}`;
            
            if (this.selectedFolder.month) {
                const monthName = this.getMonthName(this.selectedFolder.month);
                breadcrumbHTML += ` / ${monthName}`;
            }
        }

        breadcrumb.textContent = breadcrumbHTML;
    }

    applyFilters() {
        let filtered = [...this.currentFiles];

        // Filtro por búsqueda de OP
        const searchOP = document.getElementById('searchOP')?.value?.toLowerCase();
        if (searchOP) {
            filtered = filtered.filter(file => 
                file.opNumber.toLowerCase().includes(searchOP)
            );
        }

        // Filtro por año
        const filterYear = document.getElementById('filterYear')?.value;
        if (filterYear) {
            filtered = filtered.filter(file => file.year === filterYear);
        }

        // Filtro por tipo de archivo
        const filterFileType = document.getElementById('filterFileType')?.value;
        if (filterFileType) {
            filtered = filtered.filter(file => file.extension === filterFileType);
        }

        // Filtro por estado
        const filterStatus = document.getElementById('filterStatus')?.value;
        if (filterStatus) {
            filtered = filtered.filter(file => file.status === filterStatus);
        }

        // Filtro por carpeta seleccionada
        if (this.selectedFolder?.year) {
            filtered = filtered.filter(file => file.year === this.selectedFolder.year);
            
            if (this.selectedFolder.month) {
                filtered = filtered.filter(file => file.month === this.selectedFolder.month.padStart(2, '0'));
            }
        }

        this.filteredFiles = filtered;
        this.currentPage = 1;
        this.updateFilesTable();
        this.updateResultsCount();
    }

    clearAllFilters() {
        document.getElementById('searchOP').value = '';
        document.getElementById('filterYear').value = '';
        document.getElementById('filterFileType').value = '';
        document.getElementById('filterStatus').value = '';
        
        this.selectedFolder = null;
        
        // Limpiar selección del árbol
        document.querySelectorAll('.folder-tree-item').forEach(item => {
            item.classList.remove('selected');
        });
        
        this.updateBreadcrumb();
        this.applyFilters();
    }

    updateFilesTable() {
        const filesTable = document.getElementById('filesTable');
        if (!filesTable) return;

        const startIndex = (this.currentPage - 1) * this.filesPerPage;
        const endIndex = startIndex + this.filesPerPage;
        const pageFiles = this.filteredFiles.slice(startIndex, endIndex);

        let tableHTML = '';

        if (pageFiles.length === 0) {
            tableHTML = `
                <tr>
                    <td colspan="5" class="text-center py-8 text-tempel-gray">
                        <i class="fas fa-search text-4xl mb-4"></i>
                        <p>No se encontraron archivos con los filtros aplicados</p>
                    </td>
                </tr>
            `;
        } else {
            pageFiles.forEach(file => {
                const statusClass = file.status === 'approved' ? 'approved' : 'alert';
                const statusText = file.status === 'approved' ? 'Aprobado' : 'Alerta';
                
                tableHTML += `
                    <tr class="file-row hover:bg-tempel-gray-light" data-file='${JSON.stringify(file)}'>
                        <td class="py-3 px-4">
                            <div class="flex items-center">
                                <i class="${file.icon} file-icon text-${file.color}"></i>
                                <span class="font-medium text-tempel-blue-dark">${file.name}</span>
                            </div>
                        </td>
                        <td class="py-3 px-4 text-tempel-gray text-sm">
                            ${file.date.toLocaleString()}
                        </td>
                        <td class="py-3 px-4 text-tempel-gray text-sm">
                            ${file.size}
                        </td>
                        <td class="py-3 px-4">
                            <span class="status-badge ${statusClass}">
                                ${statusText}
                            </span>
                        </td>
                        <td class="py-3 px-4">
                            <div class="flex space-x-2">
                                <button class="action-btn primary text-xs" onclick="app.previewFile('${file.name}')">
                                    <i class="fas fa-eye mr-1"></i>Ver
                                </button>
                                <button class="action-btn secondary text-xs" onclick="app.downloadFile('${file.name}')">
                                    <i class="fas fa-download mr-1"></i>Descargar
                                </button>
                            </div>
                        </td>
                    </tr>
                `;
            });
        }

        filesTable.innerHTML = tableHTML;
        this.updatePagination();
    }

    updatePagination() {
        const totalPages = Math.ceil(this.filteredFiles.length / this.filesPerPage);
        
        // Actualizar botones prev/next
        const prevBtn = document.getElementById('prevPage');
        const nextBtn = document.getElementById('nextPage');
        
        if (prevBtn) prevBtn.disabled = this.currentPage <= 1;
        if (nextBtn) nextBtn.disabled = this.currentPage >= totalPages;

        // Actualizar números de página
        const pageNumbers = document.getElementById('pageNumbers');
        if (pageNumbers) {
            let paginationHTML = '';
            
            for (let i = 1; i <= Math.min(totalPages, 5); i++) {
                const isActive = i === this.currentPage ? 'active' : '';
                paginationHTML += `
                    <button class="pagination-btn ${isActive}" onclick="app.goToPage(${i})">
                        ${i}
                    </button>
                `;
            }
            
            pageNumbers.innerHTML = paginationHTML;
        }

        // Actualizar información de paginación
        const startItem = (this.currentPage - 1) * this.filesPerPage + 1;
        const endItem = Math.min(this.currentPage * this.filesPerPage, this.filteredFiles.length);
        
        document.getElementById('showingFrom').textContent = this.filteredFiles.length > 0 ? startItem : 0;
        document.getElementById('showingTo').textContent = endItem;
        document.getElementById('totalResults').textContent = this.filteredFiles.length;
    }

    updateResultsCount() {
        const resultsCount = document.getElementById('resultsCount');
        if (resultsCount) {
            resultsCount.textContent = this.filteredFiles.length;
        }
    }

    updateEvidenceStats() {
        if (!this.currentFiles.length) return;

        const totalFiles = this.currentFiles.length;
        const approvedFiles = this.currentFiles.filter(f => f.status === 'approved').length;
        const alertFiles = this.currentFiles.filter(f => f.status === 'alert').length;
        
        // Calcular almacenamiento total (simulado)
        const totalStorageGB = (totalFiles * 1.2).toFixed(1); // Promedio 1.2MB por archivo

        document.getElementById('totalFiles').textContent = totalFiles;
        document.getElementById('approvedFiles').textContent = approvedFiles;
        document.getElementById('alertFiles').textContent = alertFiles;
        document.getElementById('storageUsed').textContent = totalStorageGB;
    }

    goToPage(page) {
        this.currentPage = page;
        this.updateFilesTable();
    }

    previewFile(fileName) {
        this.showNotification(`Abriendo vista previa: ${fileName}`, 'info');
        // Aquí se implementaría la lógica de vista previa real
    }

    downloadFile(fileName) {
        this.showNotification(`Descargando: ${fileName}`, 'success');
        // Aquí se implementaría la lógica de descarga real
    }

    // ============ FUNCIONES AUXILIARES PARA VERIFICACIÓN IA ============

    showResetButton() {
        const resetBtn = document.getElementById('resetBtn');
        if (resetBtn) {
            resetBtn.classList.remove('hidden');
        }
    }

    // Función para agregar al historial de verificaciones
    addToHistory(record) {
        let history = JSON.parse(localStorage.getItem('verificationHistory') || '[]');
        history.unshift(record); // Agregar al inicio
        
        // Mantener solo los últimos 100 registros
        if (history.length > 100) {
            history = history.slice(0, 100);
        }
        
        localStorage.setItem('verificationHistory', JSON.stringify(history));
    }

    // Función para actualizar estadísticas de verificación IA
    updateStats() {
        const history = JSON.parse(localStorage.getItem('verificationHistory') || '[]');
        const today = new Date().toDateString();
        
        const todayRecords = history.filter(record => 
            new Date(record.timestamp).toDateString() === today
        );
        
        const approved = todayRecords.filter(r => r.status === 'approved').length;
        const systemErrors = todayRecords.filter(r => r.status === 'system_error').length;
        const operatorErrors = todayRecords.filter(r => r.status === 'operator_error').length;
        
        // Actualizar elementos de estadísticas si existen
        const statsElements = {
            'todayVerifications': todayRecords.length,
            'todayApproved': approved,
            'todaySystemErrors': systemErrors,
            'todayOperatorErrors': operatorErrors
        };
        
        Object.entries(statsElements).forEach(([id, value]) => {
            const element = document.getElementById(id);
            if (element) {
                element.textContent = value;
            }
        });

        // También actualizar estadísticas originales del sistema si existen
        if (this.stats) {
            this.stats.approved = this.history.filter(h => h.status === 'approved').length;
            this.stats.alerts = this.history.filter(h => h.status === 'alert').length;
            this.stats.total = this.history.length;

            const approvedCountEl = document.getElementById('approvedCount');
            const alertCountEl = document.getElementById('alertCount');
            const totalCountEl = document.getElementById('totalCount');

            if (approvedCountEl) approvedCountEl.textContent = this.stats.approved;
            if (alertCountEl) alertCountEl.textContent = this.stats.alerts;
            if (totalCountEl) totalCountEl.textContent = this.stats.total;
        }
    }
}

// Inicializar la aplicación cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', () => {
    window.app = new TemplePackageVerification();
    
    // Conectar eventos para verificación IA
    const scanBtn = document.getElementById('scanBtn');
    const analyzeBtn = document.getElementById('analyzeBtn');
    const resetBtn = document.getElementById('resetBtn');
    const operatorErrorBtn = document.getElementById('operatorError');
    const systemErrorBtn = document.getElementById('systemError');

    if (scanBtn) {
        scanBtn.addEventListener('click', () => window.app.scanOPLabel());
    }

    if (analyzeBtn) {
        analyzeBtn.addEventListener('click', () => window.app.startPhotoCapture());
    }

    if (resetBtn) {
        resetBtn.addEventListener('click', (e) => {
            // Solo actuar si no tiene un onclick personalizado
            if (!resetBtn.onclick) {
                window.app.resetInterface();
            }
        });
    }

    if (operatorErrorBtn) {
        operatorErrorBtn.addEventListener('click', () => window.app.handleOperatorError());
    }

    if (systemErrorBtn) {
        systemErrorBtn.addEventListener('click', () => window.app.handleSystemError());
    }

    // ============ FUNCIONALIDAD DEL HEADER Y SIDEBAR PROFESIONAL ============
    
    // Toggle del menú de usuario
    const userMenuToggle = document.getElementById('userMenuToggle');
    const userDropdown = document.getElementById('userDropdown');
    
    if (userMenuToggle && userDropdown) {
        userMenuToggle.addEventListener('click', (e) => {
            e.stopPropagation();
            userDropdown.classList.toggle('hidden');
        });

        // Cerrar dropdown al hacer click fuera
        document.addEventListener('click', (e) => {
            if (!userMenuToggle.contains(e.target) && !userDropdown.contains(e.target)) {
                userDropdown.classList.add('hidden');
            }
        });
    }

    // Toggle del menú admin
    const adminMenuToggle = document.getElementById('adminMenuToggle');
    const adminSubmenu = document.getElementById('adminSubmenu');
    const adminChevron = document.getElementById('adminChevron');
    
    if (adminMenuToggle && adminSubmenu && adminChevron) {
        adminMenuToggle.addEventListener('click', (e) => {
            e.stopPropagation();
            const isHidden = adminSubmenu.classList.contains('hidden');
            
            if (isHidden) {
                adminSubmenu.classList.remove('hidden');
                adminChevron.classList.add('rotate-90');
                // Animación de aparición
                adminSubmenu.style.maxHeight = '0px';
                adminSubmenu.style.opacity = '0';
                setTimeout(() => {
                    adminSubmenu.style.maxHeight = '200px';
                    adminSubmenu.style.opacity = '1';
                }, 10);
            } else {
                adminSubmenu.style.maxHeight = '0px';
                adminSubmenu.style.opacity = '0';
                adminChevron.classList.remove('rotate-90');
                setTimeout(() => {
                    adminSubmenu.classList.add('hidden');
                }, 200);
            }
        });
    }

    // Botón de cerrar sidebar (móvil)
    const sidebarClose = document.getElementById('sidebarClose');
    if (sidebarClose) {
        sidebarClose.addEventListener('click', () => {
            window.app.closeSidebar();
        });
    }

    // Animaciones y efectos hover mejorados
    const navItems = document.querySelectorAll('.nav-item');
    navItems.forEach(item => {
        item.addEventListener('mouseenter', () => {
            if (!item.classList.contains('active')) {
                item.style.transform = 'translateX(4px)';
            }
        });
        
        item.addEventListener('mouseleave', () => {
            if (!item.classList.contains('active')) {
                item.style.transform = 'translateX(0)';
            }
        });
    });
});

// Manejar redimensionamiento de ventana
window.addEventListener('resize', () => {
    if (window.app && window.innerWidth >= 1024) {
        // Mostrar sidebar en desktop
        const sidebar = document.getElementById('sidebar');
        const overlay = document.getElementById('sidebarOverlay');
        
        if (sidebar) sidebar.classList.remove('-translate-x-full');
        if (overlay) overlay.classList.add('hidden');
    }
});

// Simular actualizaciones en tiempo real cada 30 segundos
setInterval(() => {
    // Agregar caja procesada aleatoriamente (simulación de otro operador)
    if (Math.random() > 0.85) { // 15% de probabilidad cada 30 segundos
        if (window.app && !window.app.isAnalyzing) {
            // Solo simular si hay una instancia de la app y no está analizando
            console.log('Simulando procesamiento automático...');
        }
    }
}, 30000);

// Exportar para uso global si es necesario
window.TemplePackageVerification = TemplePackageVerification;