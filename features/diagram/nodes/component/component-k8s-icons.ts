import { svg as apiServerSvg } from "@thesvg/icons/k8s-api-server";
import { svg as cloudControllerManagerSvg } from "@thesvg/icons/k8s-cloud-controller-manager";
import { svg as clusterRoleSvg } from "@thesvg/icons/k8s-clusterrole";
import { svg as clusterRoleBindingSvg } from "@thesvg/icons/k8s-clusterrolebinding";
import { svg as configMapSvg } from "@thesvg/icons/k8s-configmap";
import { svg as controllerManagerSvg } from "@thesvg/icons/k8s-controller-manager";
import { svg as cronJobSvg } from "@thesvg/icons/k8s-cronjob";
import { svg as customResourceDefinitionSvg } from "@thesvg/icons/k8s-customresourcedefinition";
import { svg as daemonSetSvg } from "@thesvg/icons/k8s-daemonset";
import { svg as deploymentSvg } from "@thesvg/icons/k8s-deployment";
import { svg as endpointsSvg } from "@thesvg/icons/k8s-endpoints";
import { svg as etcdClusterSvg } from "@thesvg/icons/k8s-etcd-cluster";
import { svg as groupSvg } from "@thesvg/icons/k8s-group";
import { svg as horizontalPodAutoscalerSvg } from "@thesvg/icons/k8s-horizontalpodautoscaler";
import { svg as ingressSvg } from "@thesvg/icons/k8s-ingress";
import { svg as jobSvg } from "@thesvg/icons/k8s-job";
import { svg as kubeProxySvg } from "@thesvg/icons/k8s-kube-proxy";
import { svg as kubeletSvg } from "@thesvg/icons/k8s-kubelet";
import { svg as limitRangeSvg } from "@thesvg/icons/k8s-limitrange";
import { svg as namespaceSvg } from "@thesvg/icons/k8s-namespace";
import { svg as networkPolicySvg } from "@thesvg/icons/k8s-networkpolicy";
import { svg as persistentVolumeSvg } from "@thesvg/icons/k8s-persistentvolume";
import { svg as persistentVolumeClaimSvg } from "@thesvg/icons/k8s-persistentvolumeclaim";
import { svg as podSvg } from "@thesvg/icons/k8s-pod";
import { svg as podSecurityPolicySvg } from "@thesvg/icons/k8s-podsecuritypolicy";
import { svg as replicaSetSvg } from "@thesvg/icons/k8s-replicaset";
import { svg as resourceQuotaSvg } from "@thesvg/icons/k8s-resourcequota";
import { svg as roleSvg } from "@thesvg/icons/k8s-role";
import { svg as roleBindingSvg } from "@thesvg/icons/k8s-rolebinding";
import { svg as schedulerSvg } from "@thesvg/icons/k8s-scheduler";
import { svg as secretSvg } from "@thesvg/icons/k8s-secret";
import { svg as serviceSvg } from "@thesvg/icons/k8s-service";
import { svg as serviceAccountSvg } from "@thesvg/icons/k8s-serviceaccount";
import { svg as statefulSetSvg } from "@thesvg/icons/k8s-statefulset";
import { svg as storageClassSvg } from "@thesvg/icons/k8s-storageclass";
import { svg as userSvg } from "@thesvg/icons/k8s-user";
import { svg as volumeSvg } from "@thesvg/icons/k8s-volume";
import { svg as workerNodeSvg } from "@thesvg/icons/k8s-worker-node";
import { createRawSvgIcon, type ComponentIcon } from "./component-icon-renderer";

export const k8sIconRegistry = {
    "k8s:pod": createRawSvgIcon(podSvg, "k8s-pod"),
    "k8s:deployment": createRawSvgIcon(deploymentSvg, "k8s-deployment"),
    "k8s:stateful-set": createRawSvgIcon(statefulSetSvg, "k8s-stateful-set"),
    "k8s:daemon-set": createRawSvgIcon(daemonSetSvg, "k8s-daemon-set"),
    "k8s:replica-set": createRawSvgIcon(replicaSetSvg, "k8s-replica-set"),
    "k8s:job": createRawSvgIcon(jobSvg, "k8s-job"),
    "k8s:cron-job": createRawSvgIcon(cronJobSvg, "k8s-cron-job"),
    "k8s:hpa": createRawSvgIcon(horizontalPodAutoscalerSvg, "k8s-hpa"),
    "k8s:service": createRawSvgIcon(serviceSvg, "k8s-service"),
    "k8s:ingress": createRawSvgIcon(ingressSvg, "k8s-ingress"),
    "k8s:endpoints": createRawSvgIcon(endpointsSvg, "k8s-endpoints"),
    "k8s:network-policy": createRawSvgIcon(networkPolicySvg, "k8s-network-policy"),
    "k8s:config-map": createRawSvgIcon(configMapSvg, "k8s-config-map"),
    "k8s:secret": createRawSvgIcon(secretSvg, "k8s-secret"),
    "k8s:namespace": createRawSvgIcon(namespaceSvg, "k8s-namespace"),
    "k8s:persistent-volume": createRawSvgIcon(persistentVolumeSvg, "k8s-persistent-volume"),
    "k8s:persistent-volume-claim": createRawSvgIcon(
        persistentVolumeClaimSvg,
        "k8s-persistent-volume-claim",
    ),
    "k8s:storage-class": createRawSvgIcon(storageClassSvg, "k8s-storage-class"),
    "k8s:volume": createRawSvgIcon(volumeSvg, "k8s-volume"),
    "k8s:service-account": createRawSvgIcon(serviceAccountSvg, "k8s-service-account"),
    "k8s:role": createRawSvgIcon(roleSvg, "k8s-role"),
    "k8s:role-binding": createRawSvgIcon(roleBindingSvg, "k8s-role-binding"),
    "k8s:cluster-role": createRawSvgIcon(clusterRoleSvg, "k8s-cluster-role"),
    "k8s:cluster-role-binding": createRawSvgIcon(clusterRoleBindingSvg, "k8s-cluster-role-binding"),
    "k8s:pod-security-policy": createRawSvgIcon(podSecurityPolicySvg, "k8s-pod-security-policy"),
    "k8s:resource-quota": createRawSvgIcon(resourceQuotaSvg, "k8s-resource-quota"),
    "k8s:limit-range": createRawSvgIcon(limitRangeSvg, "k8s-limit-range"),
    "k8s:custom-resource": createRawSvgIcon(customResourceDefinitionSvg, "k8s-custom-resource"),
    "k8s:worker-node": createRawSvgIcon(workerNodeSvg, "k8s-worker-node"),
    "k8s:api-server": createRawSvgIcon(apiServerSvg, "k8s-api-server"),
    "k8s:controller-manager": createRawSvgIcon(controllerManagerSvg, "k8s-controller-manager"),
    "k8s:cloud-controller-manager": createRawSvgIcon(
        cloudControllerManagerSvg,
        "k8s-cloud-controller-manager",
    ),
    "k8s:scheduler": createRawSvgIcon(schedulerSvg, "k8s-scheduler"),
    "k8s:kubelet": createRawSvgIcon(kubeletSvg, "k8s-kubelet"),
    "k8s:kube-proxy": createRawSvgIcon(kubeProxySvg, "k8s-kube-proxy"),
    "k8s:etcd": createRawSvgIcon(etcdClusterSvg, "k8s-etcd"),
    "k8s:group": createRawSvgIcon(groupSvg, "k8s-group"),
    "k8s:user": createRawSvgIcon(userSvg, "k8s-user"),
} satisfies Record<string, ComponentIcon>;

export const k8sIconLabels: Record<keyof typeof k8sIconRegistry, string> = {
    "k8s:pod": "Pod",
    "k8s:deployment": "Deployment",
    "k8s:stateful-set": "StatefulSet",
    "k8s:daemon-set": "DaemonSet",
    "k8s:replica-set": "ReplicaSet",
    "k8s:job": "Job",
    "k8s:cron-job": "CronJob",
    "k8s:hpa": "Horizontal Pod Autoscaler",
    "k8s:service": "Service",
    "k8s:ingress": "Ingress",
    "k8s:endpoints": "Endpoints",
    "k8s:network-policy": "NetworkPolicy",
    "k8s:config-map": "ConfigMap",
    "k8s:secret": "Secret",
    "k8s:namespace": "Namespace",
    "k8s:persistent-volume": "PersistentVolume",
    "k8s:persistent-volume-claim": "PersistentVolumeClaim",
    "k8s:storage-class": "StorageClass",
    "k8s:volume": "Volume",
    "k8s:service-account": "ServiceAccount",
    "k8s:role": "Role",
    "k8s:role-binding": "RoleBinding",
    "k8s:cluster-role": "ClusterRole",
    "k8s:cluster-role-binding": "ClusterRoleBinding",
    "k8s:pod-security-policy": "PodSecurityPolicy",
    "k8s:resource-quota": "ResourceQuota",
    "k8s:limit-range": "LimitRange",
    "k8s:custom-resource": "CustomResourceDefinition",
    "k8s:worker-node": "Worker Node",
    "k8s:api-server": "API Server",
    "k8s:controller-manager": "Controller Manager",
    "k8s:cloud-controller-manager": "Cloud Controller Manager",
    "k8s:scheduler": "Scheduler",
    "k8s:kubelet": "Kubelet",
    "k8s:kube-proxy": "Kube Proxy",
    "k8s:etcd": "etcd Cluster",
    "k8s:group": "Group",
    "k8s:user": "User",
};
