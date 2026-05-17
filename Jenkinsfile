pipeline {
    agent any

    environment {
        IMAGE_NAME = 'url-shortener'
        IMAGE_TAG  = "${env.BUILD_NUMBER}"
        FULL_IMAGE = "${IMAGE_NAME}:${IMAGE_TAG}"
        DEPLOY_DIR = 'deploy'
    }

    options {
        buildDiscarder(logRotator(numToKeepStr: '10'))
        timeout(time: 25, unit: 'MINUTES')
        disableConcurrentBuilds()
    }

    stages {
        stage('Source Fetch') {
            steps {
                echo "==> Pulling source for build #${env.BUILD_NUMBER}"
                checkout scm
            }
        }

        stage('Dependency Resolution') {
            steps {
                echo "==> Installing npm dependencies"
                sh 'npm install'
            }
        }

        stage('Quality Gate (Jest)') {
            steps {
                echo "==> Executing Jest specifications"
                sh 'npm test -- --ci 2>&1 | tee qa-report.txt'
            }
            post {
                success { echo "==> All specs green" }
                failure { echo "==> Spec failures: pipeline aborts" }
            }
        }

        stage('Container Image Assembly') {
            steps {
                echo "==> Building container image ${FULL_IMAGE}"
                sh "docker build -t ${FULL_IMAGE} -t ${IMAGE_NAME}:latest ."
            }
        }

        stage('Release Validation') {
            steps {
                echo "==> Validating Ansible release playbook"
                sh """
                    ansible --version
                    ansible-playbook --syntax-check \
                        -i ${DEPLOY_DIR}/hosts.ini \
                        ${DEPLOY_DIR}/release.yml \
                        --extra-vars 'image=${FULL_IMAGE}'
                    echo "Release manifest validated for ${FULL_IMAGE}"
                """
            }
        }
    }

    post {
        always {
            echo "==> Pipeline ended with result: ${currentBuild.currentResult} (build #${env.BUILD_NUMBER})"
            cleanWs()
        }
        success { echo "==> Release ready: ${FULL_IMAGE}" }
        failure { echo "==> Pipeline failed at stage" }
    }
}
